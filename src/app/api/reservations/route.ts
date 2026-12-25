import { Prisma, ReservationStatus, RoomStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import {
  ACTIVE_RESERVATION_STATUSES,
  calculateNights,
  calculateStayPricing,
  generateUniqueReservationCode,
  hasDateOverlap,
  parseDateOnly,
  serializeReservation,
  toDateKey,
} from "@/lib/hotel";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/rate-limit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

class ReservationConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReservationConflictError";
  }
}

class ReservationValidationError extends Error {
  status: number;
  details?: Record<string, string>;

  constructor(
    message: string,
    status = 400,
    details?: Record<string, string>
  ) {
    super(message);
    this.name = "ReservationValidationError";
    this.status = status;
    this.details = details;
  }
}

export async function POST(request: NextRequest) {
  const limited = enforceRateLimit(request, "reservations:post");
  if (limited) return limited;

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

  const roomId = typeof body.roomId === "string" ? body.roomId.trim() : "";
  const roomSlug =
    typeof body.roomSlug === "string" ? body.roomSlug.trim().toLowerCase() : "";
  const guestName =
    typeof body.guestName === "string" ? body.guestName.trim() : "";
  const guestEmail =
    typeof body.guestEmail === "string" ? body.guestEmail.trim() : "";
  const guestPhone =
    typeof body.guestPhone === "string" ? body.guestPhone.trim() : "";
  const rawCheckIn =
    typeof body.checkIn === "string" ? body.checkIn.trim() : "";
  const rawCheckOut =
    typeof body.checkOut === "string" ? body.checkOut.trim() : "";
  const rawNotes = typeof body.notes === "string" ? body.notes.trim() : "";
  const notes = rawNotes.length > 0 ? rawNotes : null;

  const parsedGuests =
    typeof body.guestsCount === "number"
      ? body.guestsCount
      : typeof body.guestsCount === "string" && body.guestsCount.trim() !== ""
        ? Number(body.guestsCount)
        : NaN;

  const details: Record<string, string> = {};

  if (!roomId && !roomSlug) {
    details.roomId = "Selecione uma acomodação.";
  }
  if (guestName.length < 3 || guestName.length > 120) {
    details.guestName =
      "Informe o nome completo do hóspede (entre 3 e 120 caracteres).";
  }
  if (guestEmail.length > 160 || !EMAIL_REGEX.test(guestEmail)) {
    details.guestEmail = "Informe um e-mail válido.";
  }
  const phoneDigits = guestPhone.replace(/\D/g, "");
  if (phoneDigits.length < 8 || phoneDigits.length > 15 || guestPhone.length > 30) {
    details.guestPhone = "Informe um telefone ou WhatsApp válido com DDD.";
  }
  if (!Number.isInteger(parsedGuests) || parsedGuests < 1 || parsedGuests > 10) {
    details.guestsCount = "Informe o número de hóspedes (inteiro entre 1 e 10).";
  }

  const checkInDate = parseDateOnly(rawCheckIn);
  const checkOutDate = parseDateOnly(rawCheckOut);

  if (!checkInDate) {
    details.checkIn = "Data de check-in inválida (use YYYY-MM-DD).";
  }
  if (!checkOutDate) {
    details.checkOut = "Data de check-out inválida (use YYYY-MM-DD).";
  }

  let nights = 0;
  if (checkInDate && checkOutDate) {
    nights = calculateNights(checkInDate, checkOutDate);
    if (nights < 1) {
      details.checkOut = "O check-out deve ser pelo menos 1 dia após o check-in.";
    } else if (nights > 60) {
      details.checkOut = "Estadias online permitem no máximo 60 diárias.";
    }
  }

  if (notes && notes.length > 500) {
    details.notes = "As observações devem ter no máximo 500 caracteres.";
  }

  if (Object.keys(details).length > 0 || !checkInDate || !checkOutDate) {
    return NextResponse.json(
      { error: "Dados inválidos para concluir a reserva.", details },
      { status: 400 }
    );
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const roomSelect = {
        id: true,
        name: true,
        status: true,
        maxGuests: true,
        pricePerNightCents: true,
      };
      const room = roomId
        ? await tx.room.findUnique({ where: { id: roomId }, select: roomSelect })
        : await tx.room.findUnique({
            where: { slug: roomSlug },
            select: roomSelect,
          });

      if (!room) {
        throw new ReservationValidationError("Acomodação não encontrada.", 404);
      }

      if (room.status === RoomStatus.MAINTENANCE) {
        throw new ReservationConflictError(
          `${room.name} está em manutenção programada e não aceita reservas no momento.`
        );
      }

      if (parsedGuests > room.maxGuests) {
        throw new ReservationValidationError(
          `${room.name} comporta no máximo ${room.maxGuests} hóspede(s).`,
          400,
          {
            guestsCount: `Capacidade máxima desta acomodação: ${room.maxGuests} hóspede(s).`,
          }
        );
      }

      const activeBookings = await tx.reservation.findMany({
        where: {
          roomId: room.id,
          status: { in: [...ACTIVE_RESERVATION_STATUSES] },
        },
        select: {
          code: true,
          checkIn: true,
          checkOut: true,
        },
      });

      const conflict = activeBookings.find((booking) =>
        hasDateOverlap(checkInDate, checkOutDate, booking.checkIn, booking.checkOut)
      );

      if (conflict) {
        throw new ReservationConflictError(
          `${room.name} já está reservado entre ${toDateKey(conflict.checkIn)} e ${toDateKey(conflict.checkOut)}. Escolha outras datas ou outra acomodação.`
        );
      }

      const code = await generateUniqueReservationCode(tx);
      const pricing = calculateStayPricing(room.pricePerNightCents, nights);

      return tx.reservation.create({
        data: {
          code,
          roomId: room.id,
          guestName,
          guestEmail,
          guestPhone,
          guestsCount: parsedGuests,
          checkIn: checkInDate,
          checkOut: checkOutDate,
          nights: pricing.nights,
          subtotalCents: pricing.subtotalCents,
          serviceFeeCents: pricing.serviceFeeCents,
          totalCents: pricing.totalCents,
          notes,
          status: ReservationStatus.CONFIRMED,
        },
        include: {
          room: true,
        },
      });
    });

    const serialized = serializeReservation(created);

    return NextResponse.json(
      {
        reservation: serialized,
        whatsappUrl: serialized.whatsappUrl,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ReservationValidationError) {
      return NextResponse.json(
        {
          error: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
        { status: error.status }
      );
    }
    if (error instanceof ReservationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Conflito ao gerar código da reserva. Tente novamente." },
        { status: 409 }
      );
    }
    console.error("POST /api/reservations error:", error);
    return NextResponse.json(
      { error: "Erro ao registrar reserva." },
      { status: 500 }
    );
  }
}
