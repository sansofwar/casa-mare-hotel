export type RoomStatusType =
  | "AVAILABLE"
  | "OCCUPIED"
  | "CLEANING"
  | "MAINTENANCE";

export type ReservationStatusType =
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED";

export interface StayQuote {
  nights: number;
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
}

export interface RoomSummary {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  pricePerNightCents: number;
  maxGuests: number;
  areaSqm: number;
  bedType: string;
  viewType: string;
  amenities: string[];
  status: RoomStatusType;
  featured: boolean;
  imageUrl: string | null;
  accentColor: string;
}

export interface RoomWithAvailability extends RoomSummary {
  available: boolean;
  unavailableReason: string | null;
  quote: StayQuote | null;
}

export interface BookedRange {
  checkIn: string;
  checkOut: string;
  status: ReservationStatusType;
}

export interface ReservationRecord {
  id: string;
  code: string;
  roomId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  guestsCount: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
  notes: string | null;
  status: ReservationStatusType;
  createdAt: string;
  whatsappUrl: string;
  room: RoomSummary;
}

export interface AdminOverviewData {
  kpis: {
    totalRooms: number;
    availableRooms: number;
    occupiedRooms: number;
    cleaningRooms: number;
    maintenanceRooms: number;
    occupancyRatePercent: number;
    activeReservationsCount: number;
    arrivalsTodayCount: number;
    departuresTodayCount: number;
    expectedRevenueCents: number;
  };
  roomsByStatus: Record<RoomStatusType, number>;
  rooms: RoomSummary[];
  reservations: ReservationRecord[];
}

export const ROOM_STATUS_META: Record<
  RoomStatusType,
  { label: string; badgeClass: string; shortNote: string }
> = {
  AVAILABLE: {
    label: "Disponível",
    badgeClass:
      "bg-[var(--status-available-bg)] text-[var(--status-available-text)] border-[var(--status-available-border)]",
    shortNote: "Pronta para receber hóspedes",
  },
  OCCUPIED: {
    label: "Ocupado",
    badgeClass:
      "bg-[var(--status-occupied-bg)] text-[var(--status-occupied-text)] border-[var(--status-occupied-border)]",
    shortNote: "Hóspede em estada ativa",
  },
  CLEANING: {
    label: "Limpeza",
    badgeClass:
      "bg-[var(--status-cleaning-bg)] text-[var(--status-cleaning-text)] border-[var(--status-cleaning-border)]",
    shortNote: "Governança e vistoria em curso",
  },
  MAINTENANCE: {
    label: "Manutenção",
    badgeClass:
      "bg-[var(--status-maintenance-bg)] text-[var(--status-maintenance-text)] border-[var(--status-maintenance-border)]",
    shortNote: "Bloqueada para revisão técnica",
  },
};

export const RESERVATION_STATUS_META: Record<
  ReservationStatusType,
  { label: string; badgeClass: string }
> = {
  CONFIRMED: {
    label: "Confirmada",
    badgeClass:
      "bg-[var(--status-available-bg)] text-[var(--status-available-text)] border-[var(--status-available-border)]",
  },
  CHECKED_IN: {
    label: "Hospedado",
    badgeClass:
      "bg-[var(--status-occupied-bg)] text-[var(--status-occupied-text)] border-[var(--status-occupied-border)]",
  },
  CHECKED_OUT: {
    label: "Finalizada",
    badgeClass: "bg-[var(--bg-sand)] text-[var(--ink-secondary)] border-[var(--border-subtle)]",
  },
  CANCELLED: {
    label: "Cancelada",
    badgeClass:
      "bg-[var(--status-maintenance-bg)] text-[var(--status-maintenance-text)] border-[var(--status-maintenance-border)]",
  },
};

export function formatBRL(cents: number): string {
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

export function formatShortDateBR(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [, m, d] = dateKey.split("-");
  return `${d}/${m}`;
}

export function getOffsetDateKey(daysFromToday: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysFromToday);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const [y1, m1, d1] = checkIn.split("-").map(Number);
  const [y2, m2, d2] = checkOut.split("-").map(Number);
  if (!y1 || !y2) return 0;
  const t1 = Date.UTC(y1, m1 - 1, d1, 12, 0, 0);
  const t2 = Date.UTC(y2, m2 - 1, d2, 12, 0, 0);
  return Math.max(0, Math.round((t2 - t1) / 86400000));
}

export function formatPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}
