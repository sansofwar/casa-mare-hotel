import { NextRequest, NextResponse } from "next/server";
import { normalizeReservationCode, serializeReservation } from "@/lib/hotel";
import { prisma } from "@/lib/prisma";

const NOT_FOUND_MESSAGE =
  "Nenhuma reserva encontrada para o código informado. Confira o código no seu voucher (ex.: RES-2026-0001).";

type RouteContext = {
  params: Promise<{ code: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { code } = await context.params;
    let decoded: string;
    try {
      decoded = decodeURIComponent(code);
    } catch {
      return NextResponse.json({ error: NOT_FOUND_MESSAGE }, { status: 404 });
    }

    const normalizedCode = normalizeReservationCode(decoded);
    if (!normalizedCode) {
      return NextResponse.json({ error: NOT_FOUND_MESSAGE }, { status: 404 });
    }

    const reservation = await prisma.reservation.findUnique({
      where: { code: normalizedCode },
      include: { room: true },
    });

    if (!reservation) {
      return NextResponse.json({ error: NOT_FOUND_MESSAGE }, { status: 404 });
    }

    return NextResponse.json(
      {
        reservation: serializeReservation(reservation, { maskContact: true }),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/reservations/[code] error:", error);
    return NextResponse.json(
      { error: "Erro ao consultar reserva." },
      { status: 500 }
    );
  }
}
