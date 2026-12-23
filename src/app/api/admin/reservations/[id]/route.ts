import { ReservationStatus, RoomStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import {
  ACTIVE_RESERVATION_STATUSES,
  hasDateOverlap,
  isReservationStatus,
  serializeReservation,
  toDateKey,
} from "@/lib/hotel";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 }
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "JSON inválido no corpo da requisição." },
      { status: 400 }
    );
  }

  try {
    const { id } = await context.params;
    const existing = await prisma.reservation.findUnique({
      where: { id },
      include: { room: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Reserva não encontrada." },
        { status: 404 }
      );
    }

    const updateData: {
      status?: ReservationStatus;
      notes?: string | null;
    } = {};

    if (body.status !== undefined) {
      if (typeof body.status !== "string" || !isReservationStatus(body.status)) {
        return NextResponse.json(
          {
            error:
              "Status inválido. Use CONFIRMED, CHECKED_IN, CHECKED_OUT ou CANCELLED.",
          },
          { status: 400 }
        );
      }
      updateData.status = body.status;
    }

    if (body.notes !== undefined) {
      if (body.notes !== null && typeof body.notes !== "string") {
        return NextResponse.json(
          { error: "Campo 'notes' deve ser texto ou null." },
          { status: 400 }
        );
      }
      const trimmed = typeof body.notes === "string" ? body.notes.trim() : null;
      updateData.notes = trimmed && trimmed.length > 0 ? trimmed : null;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "Nenhum campo válido enviado para atualização." },
        { status: 400 }
      );
    }

    const nextStatus = updateData.status ?? existing.status;
    const reactivating =
      updateData.status !== undefined &&
      (ACTIVE_RESERVATION_STATUSES as readonly ReservationStatus[]).includes(
        updateData.status
      ) &&
      !(ACTIVE_RESERVATION_STATUSES as readonly ReservationStatus[]).includes(
        existing.status
      );

    if (reactivating) {
      const otherBookings = await prisma.reservation.findMany({
        where: {
          roomId: existing.roomId,
          id: { not: existing.id },
          status: { in: [...ACTIVE_RESERVATION_STATUSES] },
        },
        select: { checkIn: true, checkOut: true },
      });

      const conflict = otherBookings.find((booking) =>
        hasDateOverlap(
          existing.checkIn,
          existing.checkOut,
          booking.checkIn,
          booking.checkOut
        )
      );

      if (conflict) {
        return NextResponse.json(
          {
            error: `Não foi possível reativar: já existe reserva ativa neste quarto entre ${toDateKey(conflict.checkIn)} e ${toDateKey(conflict.checkOut)}.`,
          },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (updateData.status && updateData.status !== existing.status) {
        if (nextStatus === ReservationStatus.CHECKED_IN) {
          await tx.room.update({
            where: { id: existing.roomId },
            data: { status: RoomStatus.OCCUPIED },
          });
        } else if (nextStatus === ReservationStatus.CHECKED_OUT) {
          await tx.room.update({
            where: { id: existing.roomId },
            data: { status: RoomStatus.CLEANING },
          });
        }
      }

      return tx.reservation.update({
        where: { id: existing.id },
        data: updateData,
        include: { room: true },
      });
    });

    return NextResponse.json(
      { reservation: serializeReservation(updated) },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/admin/reservations/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar reserva." },
      { status: 500 }
    );
  }
}
