import {
  Prisma,
  Reservation,
  ReservationStatus,
  Room,
  RoomStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const SERVICE_FEE_RATE = 0.1;

export const ROOM_STATUSES: readonly RoomStatus[] = [
  "AVAILABLE",
  "OCCUPIED",
  "CLEANING",
  "MAINTENANCE",
] as const;

export const RESERVATION_STATUSES: readonly ReservationStatus[] = [
  "CONFIRMED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
] as const;

export const ACTIVE_RESERVATION_STATUSES: readonly ReservationStatus[] = [
  "CONFIRMED",
  "CHECKED_IN",
] as const;

export function isRoomStatus(value: string): value is RoomStatus {
  return (ROOM_STATUSES as readonly string[]).includes(value);
}

export function isReservationStatus(value: string): value is ReservationStatus {
  return (RESERVATION_STATUSES as readonly string[]).includes(value);
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function parseDateOnly(dateKey: string): Date | null {
  if (!isValidDateKey(dateKey)) return null;
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function toDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function calculateNights(checkIn: Date, checkOut: Date): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((checkOut.getTime() - checkIn.getTime()) / msPerDay);
}

export function hasDateOverlap(
  startA: Date,
  endA: Date,
  startB: Date,
  endB: Date
): boolean {
  return startA.getTime() < endB.getTime() && startB.getTime() < endA.getTime();
}

export function expandOccupiedDates(
  ranges: Array<{ checkIn: Date; checkOut: Date }>
): string[] {
  const occupied = new Set<string>();
  const msPerDay = 24 * 60 * 60 * 1000;

  for (const range of ranges) {
    for (
      let cursor = range.checkIn.getTime();
      cursor < range.checkOut.getTime();
      cursor += msPerDay
    ) {
      occupied.add(toDateKey(new Date(cursor)));
    }
  }

  return Array.from(occupied).sort();
}

export function calculateStayPricing(
  pricePerNightCents: number,
  nights: number
): {
  nights: number;
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
} {
  const subtotalCents = pricePerNightCents * nights;
  const serviceFeeCents = Math.round(subtotalCents * SERVICE_FEE_RATE);
  return {
    nights,
    subtotalCents,
    serviceFeeCents,
    totalCents: subtotalCents + serviceFeeCents,
  };
}

export function parseAmenities(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function serializeRoom(room: Room) {
  return {
    id: room.id,
    slug: room.slug,
    name: room.name,
    category: room.category,
    description: room.description,
    pricePerNightCents: room.pricePerNightCents,
    maxGuests: room.maxGuests,
    areaSqm: room.areaSqm,
    bedType: room.bedType,
    viewType: room.viewType,
    amenities: parseAmenities(room.amenitiesJson),
    status: room.status,
    featured: room.featured,
    imageUrl: room.imageUrl,
    accentColor: room.accentColor,
  };
}

export function normalizeReservationCode(raw: string): string | null {
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (!/^RES-\d{4}-\d{4,}$/.test(normalized)) return null;
  return normalized;
}

export async function generateUniqueReservationCode(
  db: Prisma.TransactionClient | typeof prisma = prisma
): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `RES-${year}-`;

  const latest = await db.reservation.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { code: "desc" },
    select: { code: true },
  });

  const parsedLatest = latest
    ? Number.parseInt(latest.code.slice(prefix.length), 10)
    : 0;
  const baseSeq = Number.isFinite(parsedLatest) ? parsedLatest : 0;

  for (let attempt = 1; attempt <= 20; attempt += 1) {
    const candidate = `${prefix}${String(baseSeq + attempt).padStart(4, "0")}`;
    const existing = await db.reservation.findUnique({
      where: { code: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }

  return `${prefix}${String(Date.now()).slice(-4)}`;
}

export function formatCurrencyCents(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function formatDateBR(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split("-");
  return `${d}/${m}/${y}`;
}

export function buildReservationWhatsAppUrl(params: {
  code: string;
  guestName: string;
  roomName: string;
  checkInKey: string;
  checkOutKey: string;
  nights: number;
  guestsCount: number;
  totalCents: number;
}): string {
  const hotelPhone =
    process.env.NEXT_PUBLIC_HOTEL_WHATSAPP?.replace(/\D/g, "") ||
    "5584994671154";

  const lines = [
    `Olá, Brisa Mar Boutique Hotel! Acabei de confirmar minha reserva pelo site.`,
    `Código: ${params.code}`,
    `Hóspede: ${params.guestName}`,
    `Acomodação: ${params.roomName}`,
    `Período: ${formatDateBR(params.checkInKey)} a ${formatDateBR(params.checkOutKey)} (${params.nights} diária${params.nights > 1 ? "s" : ""})`,
    `Hóspedes: ${params.guestsCount}`,
    `Total com taxas: ${formatCurrencyCents(params.totalCents)}`,
  ];

  return `https://wa.me/${hotelPhone}?text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 10) {
    return `(${digits.slice(0, 2)}) *****-${digits.slice(-4)}`;
  }
  if (digits.length >= 4) {
    return `****-${digits.slice(-4)}`;
  }
  return "****";
}

export function serializeReservation(
  reservation: Reservation & { room: Room },
  options?: { maskContact?: boolean }
) {
  const checkInKey = toDateKey(reservation.checkIn);
  const checkOutKey = toDateKey(reservation.checkOut);
  const whatsappUrl = buildReservationWhatsAppUrl({
    code: reservation.code,
    guestName: reservation.guestName,
    roomName: reservation.room.name,
    checkInKey,
    checkOutKey,
    nights: reservation.nights,
    guestsCount: reservation.guestsCount,
    totalCents: reservation.totalCents,
  });

  return {
    id: reservation.id,
    code: reservation.code,
    roomId: reservation.roomId,
    guestName: reservation.guestName,
    guestEmail: options?.maskContact
      ? maskEmail(reservation.guestEmail)
      : reservation.guestEmail,
    guestPhone: options?.maskContact
      ? maskPhone(reservation.guestPhone)
      : reservation.guestPhone,
    guestsCount: reservation.guestsCount,
    checkIn: checkInKey,
    checkOut: checkOutKey,
    nights: reservation.nights,
    subtotalCents: reservation.subtotalCents,
    serviceFeeCents: reservation.serviceFeeCents,
    totalCents: reservation.totalCents,
    notes: reservation.notes,
    status: reservation.status,
    createdAt: reservation.createdAt.toISOString(),
    whatsappUrl,
    room: serializeRoom(reservation.room),
  };
}
