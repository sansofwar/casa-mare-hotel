import { NextRequest, NextResponse } from "next/server";
import {
  ACTIVE_RESERVATION_STATUSES,
  expandOccupiedDates,
  serializeRoom,
  toDateKey,
} from "@/lib/hotel";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { slug } = await context.params;
    let decodedSlug: string;
    try {
      decodedSlug = decodeURIComponent(slug);
    } catch {
      return NextResponse.json(
        { error: "Acomodação não encontrada." },
        { status: 404 }
      );
    }
    const normalizedSlug = decodedSlug.trim().toLowerCase();
    if (!normalizedSlug) {
      return NextResponse.json(
        { error: "Acomodação não encontrada." },
        { status: 404 }
      );
    }

    const roomWithReservations = await prisma.room.findUnique({
      where: { slug: normalizedSlug },
      include: {
        reservations: {
          where: {
            status: { in: [...ACTIVE_RESERVATION_STATUSES] },
          },
          orderBy: { checkIn: "asc" },
          select: {
            checkIn: true,
            checkOut: true,
            status: true,
          },
        },
      },
    });

    if (!roomWithReservations) {
      return NextResponse.json(
        { error: "Acomodação não encontrada." },
        { status: 404 }
      );
    }

    const { reservations, ...room } = roomWithReservations;

    const bookedRanges = reservations.map((item) => ({
      checkIn: toDateKey(item.checkIn),
      checkOut: toDateKey(item.checkOut),
      status: item.status,
    }));

    const unavailableDates = expandOccupiedDates(reservations);

    return NextResponse.json(
      {
        room: serializeRoom(room),
        bookedRanges,
        unavailableDates,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/rooms/[slug] error:", error);
    return NextResponse.json(
      { error: "Erro ao carregar detalhes da acomodação." },
      { status: 500 }
    );
  }
}
