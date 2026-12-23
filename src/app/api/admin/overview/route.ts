import { ReservationStatus, RoomStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  ACTIVE_RESERVATION_STATUSES,
  getTodayDateKey,
  serializeReservation,
  serializeRoom,
  toDateKey,
} from "@/lib/hotel";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [rooms, reservations] = await Promise.all([
      prisma.room.findMany({
        orderBy: [{ featured: "desc" }, { pricePerNightCents: "asc" }],
      }),
      prisma.reservation.findMany({
        include: { room: true },
        orderBy: [{ checkIn: "asc" }, { createdAt: "desc" }],
      }),
    ]);

    const roomsByStatus: Record<RoomStatus, number> = {
      AVAILABLE: 0,
      OCCUPIED: 0,
      CLEANING: 0,
      MAINTENANCE: 0,
    };

    for (const room of rooms) {
      roomsByStatus[room.status] += 1;
    }

    const todayKey = getTodayDateKey();
    let activeReservationsCount = 0;
    let arrivalsTodayCount = 0;
    let departuresTodayCount = 0;
    let expectedRevenueCents = 0;

    for (const res of reservations) {
      const isActive = (
        ACTIVE_RESERVATION_STATUSES as readonly ReservationStatus[]
      ).includes(res.status);
      if (isActive) {
        activeReservationsCount += 1;
      }
      if (res.status !== ReservationStatus.CANCELLED) {
        expectedRevenueCents += res.totalCents;
      }
      if (
        res.status === ReservationStatus.CONFIRMED &&
        toDateKey(res.checkIn) === todayKey
      ) {
        arrivalsTodayCount += 1;
      }
      if (
        res.status === ReservationStatus.CHECKED_IN &&
        toDateKey(res.checkOut) === todayKey
      ) {
        departuresTodayCount += 1;
      }
    }

    const operableRooms = rooms.length - roomsByStatus.MAINTENANCE;
    const occupancyRatePercent =
      operableRooms > 0
        ? Math.round((roomsByStatus.OCCUPIED / operableRooms) * 100)
        : 0;

    return NextResponse.json(
      {
        kpis: {
          totalRooms: rooms.length,
          availableRooms: roomsByStatus.AVAILABLE,
          occupiedRooms: roomsByStatus.OCCUPIED,
          cleaningRooms: roomsByStatus.CLEANING,
          maintenanceRooms: roomsByStatus.MAINTENANCE,
          occupancyRatePercent,
          activeReservationsCount,
          arrivalsTodayCount,
          departuresTodayCount,
          expectedRevenueCents,
        },
        roomsByStatus,
        rooms: rooms.map(serializeRoom),
        reservations: reservations.map((res) => serializeReservation(res)),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json(
      { error: "Erro ao carregar painel da recepção." },
      { status: 500 }
    );
  }
}
