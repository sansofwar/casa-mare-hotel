"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink, LogIn, LogOut, X, XCircle } from "lucide-react";
import {
  formatBRL,
  formatShortDateBR,
  getOffsetDateKey,
  RESERVATION_STATUS_META,
  type ReservationRecord,
  type ReservationStatusType,
  type RoomSummary,
} from "@/lib/hotel-types";

interface OccupancyTimelineProps {
  rooms: RoomSummary[];
  reservations: ReservationRecord[];
  busyReservationId: string | null;
  onAction: (
    reservationId: string,
    nextStatus: ReservationStatusType,
    code: string
  ) => void;
}

const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

export default function OccupancyTimeline({
  rooms,
  reservations,
  busyReservationId,
  onAction,
}: OccupancyTimelineProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const key = getOffsetDateKey(idx);
      const [y, m, d] = key.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      return {
        key,
        weekday: WEEKDAY_SHORT[dt.getDay()],
        label: `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`,
        isToday: idx === 0,
      };
    });
  }, []);

  const windowStart = days[0].key;
  const windowEnd = getOffsetDateKey(7);

  const barsByRoom = useMemo(() => {
    const map = new Map<
      string,
      Array<{
        reservation: ReservationRecord;
        startCol: number;
        span: number;
      }>
    >();

    for (const room of rooms) {
      map.set(room.id, []);
    }

    for (const res of reservations) {
      if (res.status === "CANCELLED") continue;
      if (res.checkOut <= windowStart || res.checkIn >= windowEnd) continue;

      let startCol = 0;
      let endCol = 7;

      for (let i = 0; i < days.length; i++) {
        if (days[i].key === res.checkIn) {
          startCol = i;
        }
        if (days[i].key === res.checkOut) {
          endCol = i;
        }
      }

      if (res.checkIn < windowStart) startCol = 0;
      if (res.checkOut >= windowEnd) endCol = 7;

      const span = Math.max(1, endCol - startCol);
      const list = map.get(res.roomId) ?? [];
      list.push({ reservation: res, startCol, span });
      map.set(res.roomId, list);
    }

    return map;
  }, [rooms, reservations, days, windowStart, windowEnd]);

  const selectedReservation = useMemo(
    () => reservations.find((r) => r.id === selectedId) ?? null,
    [reservations, selectedId]
  );

  return (
    <section
      aria-labelledby="timeline-heading"
      className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hotel-shadow sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="timeline-heading"
            className="font-editorial text-xl font-semibold text-[var(--ink-primary)]"
          >
            Linha do Tempo de Ocupação (7 dias)
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            Clique em qualquer barra de reserva para executar Check-in, Check-out ou abrir o voucher.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-navy)]" />
            Hospedado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-olive)]" />
            Confirmada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-gold)]" />
            Finalizada
          </span>
        </div>
      </div>

      <div className="max-w-full overflow-x-auto pb-2">
        <div className="min-w-[680px]">
          <div className="grid grid-cols-[190px_repeat(7,minmax(0,1fr))] border-b border-[var(--border-subtle)] pb-2.5">
            <span className="px-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Suíte
            </span>
            {days.map((day) => (
              <div
                key={day.key}
                className={`rounded-lg px-1.5 py-1 text-center font-mono text-[11px] ${
                  day.isToday
                    ? "bg-[var(--brand-navy)] font-semibold text-white"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                <p className="text-[10px] uppercase opacity-80">
                  {day.isToday ? "Hoje" : day.weekday}
                </p>
                <p className="tabular-nums">{day.label}</p>
              </div>
            ))}
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {rooms.map((room) => {
              const roomBars = barsByRoom.get(room.id) ?? [];

              return (
                <div
                  key={room.id}
                  className="grid grid-cols-[190px_repeat(7,minmax(0,1fr))] items-center py-2.5"
                >
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                      {room.name}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--ink-secondary)]">
                      {room.category}
                    </p>
                  </div>

                  <div className="relative col-span-7 grid h-11 grid-cols-7 items-center gap-1">
                    {days.map((day) => (
                      <div
                        key={day.key}
                        className={`h-full rounded-lg border border-dashed ${
                          day.isToday
                            ? "border-[var(--brand-navy)]/30 bg-[var(--bg-sand)]/55"
                            : "border-[var(--border-subtle)]/70 bg-[var(--bg-canvas)]/55"
                        }`}
                      />
                    ))}

                    {roomBars.map(({ reservation, startCol, span }) => {
                      const isSelected = selectedId === reservation.id;
                      const barColor =
                        reservation.status === "CHECKED_IN"
                          ? "bg-[var(--brand-navy)] text-white"
                          : reservation.status === "CONFIRMED"
                            ? "bg-[var(--accent-olive)] text-white"
                            : "bg-[var(--accent-gold)] text-white";

                      return (
                        <button
                          key={reservation.id}
                          type="button"
                          onClick={() =>
                            setSelectedId((prev) =>
                              prev === reservation.id ? null : reservation.id
                            )
                          }
                          style={{
                            gridColumn: `${startCol + 1} / span ${span}`,
                          }}
                          className={`absolute inset-y-1 left-0.5 right-0.5 flex items-center justify-between gap-2 overflow-hidden rounded-lg px-2.5 text-left text-[11px] font-semibold shadow-sm transition hover:brightness-110 ${barColor} ${
                            isSelected ? "ring-2 ring-[var(--accent-gold)] ring-offset-1" : ""
                          }`}
                        >
                          <span className="truncate">
                            {reservation.guestName.split(" ")[0]}
                          </span>
                          <span className="hidden shrink-0 font-mono text-[10px] opacity-85 sm:inline">
                            {reservation.code.slice(-4)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedReservation && (
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
                {selectedReservation.code}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  RESERVATION_STATUS_META[selectedReservation.status].badgeClass
                }`}
              >
                {RESERVATION_STATUS_META[selectedReservation.status].label}
              </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
              {selectedReservation.guestName} · {selectedReservation.room.name}
            </p>
            <p className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
              {formatShortDateBR(selectedReservation.checkIn)} →{" "}
              {formatShortDateBR(selectedReservation.checkOut)} ·{" "}
              {formatBRL(selectedReservation.totalCents)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedReservation.status === "CONFIRMED" && (
              <>
                <button
                  type="button"
                  disabled={busyReservationId === selectedReservation.id}
                  onClick={() =>
                    onAction(
                      selectedReservation.id,
                      "CHECKED_IN",
                      selectedReservation.code
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--brand-navy)] px-3.5 text-xs font-semibold text-white"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Check-in</span>
                </button>
                <button
                  type="button"
                  disabled={busyReservationId === selectedReservation.id}
                  onClick={() =>
                    onAction(
                      selectedReservation.id,
                      "CANCELLED",
                      selectedReservation.code
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--status-maintenance-border)] bg-[var(--status-maintenance-bg)] px-3.5 text-xs font-semibold text-[var(--status-maintenance-text)]"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Cancelar</span>
                </button>
              </>
            )}

            {selectedReservation.status === "CHECKED_IN" && (
              <button
                type="button"
                disabled={busyReservationId === selectedReservation.id}
                onClick={() =>
                  onAction(
                    selectedReservation.id,
                    "CHECKED_OUT",
                    selectedReservation.code
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-olive)] px-3.5 text-xs font-semibold text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Check-out</span>
              </button>
            )}

            <Link
              href={`/consulta?code=${encodeURIComponent(selectedReservation.code)}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              <span>Voucher</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Fechar detalhes da barra selecionada"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
