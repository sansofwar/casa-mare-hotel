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

class ReservationConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReservationConflictError";
  }
}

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
      select: {
        id: true,
        roomId: true,
        status: true,
        checkIn: true,
        checkOut: true,
      },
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
      if (trimmed && trimmed.length > 500) {
        return NextResponse.json(
          { error: "As observações devem ter no máximo 500 caracteres." },
          { status: 400 }
        );
      }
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

    const updated = await prisma.$transaction(async (tx) => {
      if (reactivating) {
        const otherBookings = await tx.reservation.findMany({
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
          throw new ReservationConflictError(
            `Não foi possível reativar: já existe reserva ativa neste quarto entre ${toDateKey(conflict.checkIn)} e ${toDateKey(conflict.checkOut)}.`
          );
        }
      }

      const roomStatusTarget =
        updateData.status && updateData.status !== existing.status
          ? nextStatus === ReservationStatus.CHECKED_IN
            ? RoomStatus.OCCUPIED
            : nextStatus === ReservationStatus.CHECKED_OUT
              ? RoomStatus.CLEANING
              : null
          : null;

      if (roomStatusTarget) {
        const [, updatedReservation] = await Promise.all([
          tx.room.update({
            where: { id: existing.roomId },
            data: { status: roomStatusTarget },
          }),
          tx.reservation.update({
            where: { id: existing.id },
            data: updateData,
            include: { room: true },
          }),
        ]);
        return updatedReservation;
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
    if (error instanceof ReservationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("PATCH /api/admin/reservations/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar reserva." },
      { status: 500 }
    );
  }
}
