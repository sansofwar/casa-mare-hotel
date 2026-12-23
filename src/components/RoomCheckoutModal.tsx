"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  Coffee,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import {
  diffNights,
  formatBRL,
  formatDateBR,
  formatPhoneMask,
  getOffsetDateKey,
  type ReservationRecord,
  type RoomWithAvailability,
} from "@/lib/hotel-types";
import DateRangeCalendar from "./DateRangeCalendar";
import RoomPhoto from "./RoomPhoto";
import VoucherCard from "./VoucherCard";

interface RoomCheckoutModalProps {
  room: RoomWithAvailability | null;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  onClose: () => void;
  onReservationCreated: () => void;
}

export default function RoomCheckoutModal({
  room,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  onClose,
  onReservationCreated,
}: RoomCheckoutModalProps) {
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guestsCount, setGuestsCount] = useState(initialGuests);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [unavailableDates, setUnavailableDates] = useState<string[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmedReservation, setConfirmedReservation] =
    useState<ReservationRecord | null>(null);

  useEffect(() => {
    if (!room) return;
    setCheckIn(initialCheckIn || getOffsetDateKey(1));
    setCheckOut(initialCheckOut || getOffsetDateKey(3));
    setGuestsCount(Math.min(initialGuests || 2, room.maxGuests));
    setErrorBanner(null);
    setIsConflict(false);
    setFieldErrors({});
    setConfirmedReservation(null);

    let cancelled = false;
    setLoadingDetails(true);
    fetch(`/api/rooms/${encodeURIComponent(room.slug)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { unavailableDates?: string[] } | null) => {
        if (!cancelled && Array.isArray(data?.unavailableDates)) {
          setUnavailableDates(data.unavailableDates);
        }
      })
      .catch(() => {
        if (!cancelled) setUnavailableDates([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetails(false);
      });

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", handleKey);
    };
  }, [room, initialCheckIn, initialCheckOut, initialGuests, onClose]);

  const nights = useMemo(
    () => (checkIn && checkOut ? diffNights(checkIn, checkOut) : 0),
    [checkIn, checkOut]
  );

  const pricing = useMemo(() => {
    if (!room || nights < 1) return null;
    const subtotalCents = room.pricePerNightCents * nights;
    const serviceFeeCents = Math.round(subtotalCents * 0.1);
    return {
      nights,
      subtotalCents,
      serviceFeeCents,
      totalCents: subtotalCents + serviceFeeCents,
    };
  }, [room, nights]);

  if (!room) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorBanner(null);
    setIsConflict(false);
    setFieldErrors({});

    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: room.id,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim(),
          guestPhone: guestPhone.trim(),
          guestsCount,
          checkIn,
          checkOut,
          notes: notes.trim() || undefined,
        }),
      });

      const data = (await response.json()) as {
        reservation?: ReservationRecord;
        error?: string;
        details?: Record<string, string>;
      };

      if (!response.ok || !data.reservation) {
        setIsConflict(response.status === 409);
        setErrorBanner(data.error || "Não foi possível confirmar a reserva.");
        setFieldErrors(data.details ?? {});
        return;
      }

      setConfirmedReservation(data.reservation);
      onReservationCreated();
    } catch {
      setErrorBanner("Falha de conexão ao tentar registrar a reserva.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reservar ${room.name}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D1E24]/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[95svh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-2xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative shrink-0 no-print">
          {confirmedReservation ? (
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
                  Voucher emitido
                </p>
                <h2 className="truncate font-editorial text-xl font-medium text-[var(--ink-primary)]">
                  Reserva {confirmedReservation.code}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar modal"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <div className="relative h-44 w-full sm:h-56">
              <RoomPhoto
                slug={room.slug}
                name={room.name}
                category={room.category}
                viewType={room.viewType}
                areaSqm={room.areaSqm}
                aspectClass="h-full"
                sizes="(max-width: 1024px) 100vw, 960px"
                showBadges={false}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1E24]/85 via-[#0D1E24]/25 to-[#0D1E24]/30"
              />

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar modal"
                className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-[#0D1E24]/55 text-white backdrop-blur-md transition hover:bg-[#0D1E24]/80"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="absolute inset-x-5 bottom-4 flex flex-wrap items-end justify-between gap-3 text-white sm:inset-x-6">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E4C28E]">
                    {room.category} · {room.areaSqm} m²
                  </p>
                  <h2 className="mt-0.5 truncate font-editorial text-2xl font-normal sm:text-3xl">
                    {room.name}
                  </h2>
                </div>
                <p className="rounded-full border border-white/20 bg-white/12 px-3.5 py-1.5 font-mono text-xs font-semibold tabular-nums backdrop-blur-md">
                  {formatBRL(room.pricePerNightCents)} / noite
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {confirmedReservation ? (
            <div className="space-y-4">
              <div className="no-print flex items-center gap-3 rounded-2xl border border-[var(--status-available-border)] bg-[var(--status-available-bg)] px-4 py-3 text-sm text-[var(--status-available-text)]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <p>
                  Reserva confirmada com sucesso. Guarde o código{" "}
                  <strong className="font-mono">
                    {confirmedReservation.code}
                  </strong>{" "}
                  para consulta ou check-in.
                </p>
              </div>
              <VoucherCard
                reservation={confirmedReservation}
                showLookupShortcut
              />
            </div>
          ) : (
            <form
              id="room-checkout-form"
              onSubmit={handleSubmit}
              noValidate
              className="grid grid-cols-1 gap-6 pb-20 lg:grid-cols-12 lg:pb-0"
            >
              <div className="min-w-0 space-y-5 lg:col-span-6">
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                      1. Escolha as datas disponíveis
                    </p>
                    {loadingDetails && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                        <RefreshCw className="h-3 w-3 animate-spin" />
                        Sincronizando agenda
                      </span>
                    )}
                  </div>

                  <DateRangeCalendar
                    checkIn={checkIn}
                    checkOut={checkOut}
                    unavailableDates={unavailableDates}
                    onChange={(nextIn, nextOut) => {
                      setCheckIn(nextIn);
                      setCheckOut(nextOut);
                      setErrorBanner(null);
                    }}
                    compact
                  />
                  {(fieldErrors.checkIn || fieldErrors.checkOut) && (
                    <p className="mt-1.5 text-xs text-[var(--status-maintenance-text)]">
                      {fieldErrors.checkIn || fieldErrors.checkOut}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {room.description}
                  </p>
                  <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--ink-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Maximize2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                      {room.areaSqm} m²
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                      Até {room.maxGuests} hóspedes
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BedDouble className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                      {room.bedType}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[var(--accent-olive)]">
                      <Coffee className="h-3.5 w-3.5" />
                      Café da manhã incluso
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {room.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] text-[var(--ink-secondary)]"
                      >
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="min-w-0 space-y-4 lg:col-span-6">
                <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                    2. Dados do hóspede
                  </p>

                  <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5">
                    <div>
                      <p className="text-xs font-medium text-[var(--ink-primary)]">
                        Número de hóspedes
                      </p>
                      <p className="text-[11px] text-[var(--ink-secondary)]">
                        Capacidade máxima: {room.maxGuests} pessoa(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setGuestsCount((g) => Math.max(1, g - 1))
                        }
                        disabled={guestsCount <= 1}
                        aria-label="Diminuir hóspedes"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono text-sm font-semibold tabular-nums">
                        {guestsCount}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setGuestsCount((g) =>
                            Math.min(room.maxGuests, g + 1)
                          )
                        }
                        disabled={guestsCount >= room.maxGuests}
                        aria-label="Aumentar hóspedes"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="guest-name"
                        className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        Nome completo *
                      </label>
                      <input
                        id="guest-name"
                        type="text"
                        value={guestName}
                        onChange={(event) => setGuestName(event.target.value)}
                        placeholder="Ex.: Mariana Albuquerque"
                        className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-navy)]"
                      />
                      {fieldErrors.guestName && (
                        <p className="mt-1 text-xs text-[var(--status-maintenance-text)]">
                          {fieldErrors.guestName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="guest-email"
                        className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        E-mail *
                      </label>
                      <input
                        id="guest-email"
                        type="email"
                        value={guestEmail}
                        onChange={(event) => setGuestEmail(event.target.value)}
                        placeholder="voce@email.com"
                        className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-navy)]"
                      />
                      {fieldErrors.guestEmail && (
                        <p className="mt-1 text-xs text-[var(--status-maintenance-text)]">
                          {fieldErrors.guestEmail}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="guest-phone"
                        className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        WhatsApp com DDD *
                      </label>
                      <input
                        id="guest-phone"
                        type="tel"
                        value={guestPhone}
                        onChange={(event) =>
                          setGuestPhone(formatPhoneMask(event.target.value))
                        }
                        placeholder="(84) 99999-0000"
                        className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 font-mono text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-navy)]"
                      />
                      {fieldErrors.guestPhone && (
                        <p className="mt-1 text-xs text-[var(--status-maintenance-text)]">
                          {fieldErrors.guestPhone}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="guest-notes"
                        className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        Observações especiais (opcional)
                      </label>
                      <textarea
                        id="guest-notes"
                        rows={2}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder="Previsão de chegada, celebração ou preferência de travesseiro."
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--brand-navy)]"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sand)]/60 p-4 sm:p-5">
                  {pricing ? (
                    <div className="space-y-2 text-xs sm:text-sm">
                      <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                        <span>Período</span>
                        <span className="font-mono tabular-nums text-[var(--ink-primary)]">
                          {formatDateBR(checkIn)} → {formatDateBR(checkOut)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                        <span>
                          {pricing.nights} diária
                          {pricing.nights > 1 ? "s" : ""} x{" "}
                          {formatBRL(room.pricePerNightCents)}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatBRL(pricing.subtotalCents)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--ink-secondary)]">
                        <span>Taxa de serviço (10%)</span>
                        <span className="font-mono tabular-nums">
                          {formatBRL(pricing.serviceFeeCents)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[var(--accent-olive)]">
                        <span>Café da manhã artesanal</span>
                        <span className="text-xs font-semibold uppercase tracking-wider">
                          Incluso
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[var(--border-strong)]/60 pt-2.5 text-base font-semibold text-[var(--ink-primary)]">
                        <span>Total da estada</span>
                        <span className="font-mono text-lg tabular-nums">
                          {formatBRL(pricing.totalCents)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--status-cleaning-text)]">
                      Clique em duas datas livres no calendário ao lado (entrada e saída) para calcular a tarifa.
                    </p>
                  )}
                </div>

                {errorBanner && (
                  <div
                    role="alert"
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
                      isConflict
                        ? "border-[var(--status-cleaning-border)] bg-[var(--status-cleaning-bg)] text-[var(--status-cleaning-text)]"
                        : "border-[var(--status-maintenance-border)] bg-[var(--status-maintenance-bg)] text-[var(--status-maintenance-text)]"
                    }`}
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">
                        {isConflict
                          ? "Conflito de disponibilidade"
                          : "Verifique os dados informados"}
                      </p>
                      <p className="mt-0.5">{errorBanner}</p>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !pricing}
                  className="hidden min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy-hover)] disabled:opacity-60 lg:inline-flex"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Confirmando reserva...</span>
                    </>
                  ) : (
                    <span>
                      Confirmar reserva{" "}
                      {pricing ? `· ${formatBRL(pricing.totalCents)}` : ""}
                    </span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {!confirmedReservation && (
          <div className="no-print sticky bottom-0 z-20 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/96 px-4 py-3 backdrop-blur-md lg:hidden">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                {pricing
                  ? `${pricing.nights} diária${pricing.nights > 1 ? "s" : ""} + taxa`
                  : "Selecione as datas"}
              </p>
              <p className="font-mono text-base font-semibold tabular-nums text-[var(--ink-primary)]">
                {pricing
                  ? formatBRL(pricing.totalCents)
                  : formatBRL(room.pricePerNightCents)}
              </p>
            </div>
            <button
              type="submit"
              form="room-checkout-form"
              disabled={submitting || !pricing}
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--brand-navy-hover)] disabled:opacity-60"
            >
              {submitting ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <span>Confirmar reserva</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
