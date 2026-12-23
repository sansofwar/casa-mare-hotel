import { RoomStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import {
  ACTIVE_RESERVATION_STATUSES,
  calculateNights,
  calculateStayPricing,
  hasDateOverlap,
  parseDateOnly,
  serializeRoom,
} from "@/lib/hotel";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const rawCheckIn = searchParams.get("checkIn")?.trim() ?? "";
    const rawCheckOut = searchParams.get("checkOut")?.trim() ?? "";
    const rawGuests = searchParams.get("guests")?.trim() ?? "";
    const rawCategory = searchParams.get("category")?.trim() ?? "";
    const availableOnly =
      searchParams.get("availableOnly")?.trim().toLowerCase() === "true";

    let checkInDate: Date | null = null;
    let checkOutDate: Date | null = null;
    let nights = 0;

    if (rawCheckIn || rawCheckOut) {
      if (!rawCheckIn || !rawCheckOut) {
        return NextResponse.json(
          { error: "Informe tanto checkIn quanto checkOut (YYYY-MM-DD)." },
          { status: 400 }
        );
      }

      checkInDate = parseDateOnly(rawCheckIn);
      checkOutDate = parseDateOnly(rawCheckOut);

      if (!checkInDate || !checkOutDate) {
        return NextResponse.json(
          { error: "Datas inválidas. Use o formato YYYY-MM-DD." },
          { status: 400 }
        );
      }

      nights = calculateNights(checkInDate, checkOutDate);
      if (nights < 1) {
        return NextResponse.json(
          { error: "A data de check-out deve ser posterior à data de check-in." },
          { status: 400 }
        );
      }
      if (nights > 60) {
        return NextResponse.json(
          { error: "Estadias online permitem no máximo 60 diárias." },
          { status: 400 }
        );
      }
    }

    let guests: number | null = null;
    if (rawGuests) {
      const parsed = Number.parseInt(rawGuests, 10);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 10) {
        return NextResponse.json(
          { error: "Parâmetro 'guests' deve ser um inteiro entre 1 e 10." },
          { status: 400 }
        );
      }
      guests = parsed;
    }

    const [allRooms, activeReservations] = await Promise.all([
      prisma.room.findMany({
        orderBy: [{ featured: "desc" }, { pricePerNightCents: "asc" }],
      }),
      prisma.reservation.findMany({
        where: {
          status: { in: [...ACTIVE_RESERVATION_STATUSES] },
        },
        select: {
          roomId: true,
          checkIn: true,
          checkOut: true,
        },
      }),
    ]);

    const categories = Array.from(
      new Set(allRooms.map((room) => room.category))
    );

    const reservationsByRoom = new Map<
      string,
      Array<{ checkIn: Date; checkOut: Date }>
    >();
    for (const res of activeReservations) {
      const list = reservationsByRoom.get(res.roomId) ?? [];
      list.push({ checkIn: res.checkIn, checkOut: res.checkOut });
      reservationsByRoom.set(res.roomId, list);
    }

    const filteredRooms = allRooms
      .filter((room) => {
        if (
          rawCategory &&
          rawCategory.toLowerCase() !== "all" &&
          room.category.toLowerCase() !== rawCategory.toLowerCase()
        ) {
          return false;
        }
        if (guests !== null && room.maxGuests < guests) {
          return false;
        }
        return true;
      })
      .map((room) => {
        let available = room.status !== RoomStatus.MAINTENANCE;
        let unavailableReason: string | null = available
          ? null
          : "Em manutenção programada";

        if (available && checkInDate && checkOutDate) {
          const roomBookings = reservationsByRoom.get(room.id) ?? [];
          const hasConflict = roomBookings.some((booking) =>
            hasDateOverlap(
              checkInDate as Date,
              checkOutDate as Date,
              booking.checkIn,
              booking.checkOut
            )
          );
          if (hasConflict) {
            available = false;
            unavailableReason = "Indisponível para as datas selecionadas";
          }
        }

        const quote =
          checkInDate && checkOutDate
            ? calculateStayPricing(room.pricePerNightCents, nights)
            : null;

        return {
          ...serializeRoom(room),
          available,
          unavailableReason,
          quote,
        };
      })
      .filter((room) => (!availableOnly ? true : room.available));

    const availableCount = filteredRooms.filter((r) => r.available).length;

    return NextResponse.json(
      {
        rooms: filteredRooms,
        categories,
        total: filteredRooms.length,
        availableCount,
        filters: {
          checkIn: rawCheckIn || null,
          checkOut: rawCheckOut || null,
          nights: nights || null,
          guests,
          category: rawCategory || null,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/rooms error:", error);
    return NextResponse.json(
      { error: "Erro ao consultar quartos disponíveis." },
      { status: 500 }
    );
  }
}
