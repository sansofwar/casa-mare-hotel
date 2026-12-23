"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  diffNights,
  formatDateBR,
  getOffsetDateKey,
} from "@/lib/hotel-types";

interface DateRangeCalendarProps {
  checkIn: string;
  checkOut: string;
  unavailableDates?: string[];
  onChange: (nextCheckIn: string, nextCheckOut: string) => void;
  compact?: boolean;
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

const MONTHS_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
] as const;

function makeDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseMonthStart(dateKey: string): { year: number; month: number } {
  const fallback = new Date();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return { year: fallback.getFullYear(), month: fallback.getMonth() };
  }
  const [y, m] = dateKey.split("-").map(Number);
  return { year: y, month: m - 1 };
}

function rangeHasBlockedDate(
  startKey: string,
  endKey: string,
  blockedSet: Set<string>
): boolean {
  if (blockedSet.size === 0) return false;
  const [y1, m1, d1] = startKey.split("-").map(Number);
  const [y2, m2, d2] = endKey.split("-").map(Number);
  const startMs = Date.UTC(y1, m1 - 1, d1, 12, 0, 0);
  const endMs = Date.UTC(y2, m2 - 1, d2, 12, 0, 0);
  for (let cursor = startMs; cursor < endMs; cursor += 86400000) {
    const dt = new Date(cursor);
    const key = makeDateKey(
      dt.getUTCFullYear(),
      dt.getUTCMonth(),
      dt.getUTCDate()
    );
    if (blockedSet.has(key)) return true;
  }
  return false;
}

export default function DateRangeCalendar({
  checkIn,
  checkOut,
  unavailableDates = [],
  onChange,
  compact = false,
}: DateRangeCalendarProps) {
  const todayKey = useMemo(() => getOffsetDateKey(0), []);
  const initialCursor = useMemo(
    () => parseMonthStart(checkIn || todayKey),
    [checkIn, todayKey]
  );

  const [viewYear, setViewYear] = useState(initialCursor.year);
  const [viewMonth, setViewMonth] = useState(initialCursor.month);
  const [pickingCheckout, setPickingCheckout] = useState(false);
  const [rangeNotice, setRangeNotice] = useState<string | null>(null);

  const blockedSet = useMemo(
    () => new Set(unavailableDates),
    [unavailableDates]
  );

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, key: `empty-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, key: makeDateKey(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (dateKey: string) => {
    setRangeNotice(null);

    if (!pickingCheckout || !checkIn || dateKey <= checkIn) {
      if (blockedSet.has(dateKey)) return;
      onChange(dateKey, "");
      setPickingCheckout(true);
      return;
    }

    if (rangeHasBlockedDate(checkIn, dateKey, blockedSet)) {
      setRangeNotice(
        "O intervalo escolhido passa por datas já ocupadas. Escolha um período livre."
      );
      onChange(dateKey, "");
      setPickingCheckout(true);
      return;
    }

    onChange(checkIn, dateKey);
    setPickingCheckout(false);
  };

  const nights = checkIn && checkOut ? diffNights(checkIn, checkOut) : 0;

  return (
    <div className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={goPrevMonth}
          aria-label="Mês anterior"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <p className="font-editorial text-base font-medium text-[var(--ink-primary)]">
          {MONTHS_PT[viewMonth]} {viewYear}
        </p>

        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Próximo mês"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--ink-secondary)]"
          >
            {day}
          </span>
        ))}

        {calendarCells.map((cell) => {
          if (cell.day === null) {
            return <div key={cell.key} className="h-9" />;
          }

          const isPast = cell.key < todayKey;
          const isOccupied = blockedSet.has(cell.key);
          const isStart = cell.key === checkIn;
          const isEnd = cell.key === checkOut;
          const isInRange =
            Boolean(checkIn && checkOut) &&
            cell.key > checkIn &&
            cell.key < checkOut;

          const canSelectAsCheckout =
            pickingCheckout && Boolean(checkIn) && cell.key > checkIn;
          const isDisabled = isPast || (isOccupied && !canSelectAsCheckout);

          let cellStyle =
            "text-[var(--ink-primary)] hover:bg-[var(--bg-sand)]";
          if (isStart || isEnd) {
            cellStyle =
              "bg-[var(--brand-navy)] text-white font-semibold shadow-sm";
          } else if (isInRange) {
            cellStyle =
              "bg-[var(--bg-sand)] text-[var(--brand-navy)] font-medium";
          } else if (isOccupied) {
            cellStyle =
              "bg-[var(--bg-canvas)] text-[var(--ink-secondary)]/55 line-through decoration-[var(--status-maintenance-text)]/60";
          } else if (isPast) {
            cellStyle = "text-[var(--ink-secondary)]/35";
          }

          return (
            <button
              key={cell.key}
              type="button"
              disabled={isDisabled}
              onClick={() => handleSelectDay(cell.key)}
              aria-label={`Selecionar ${formatDateBR(cell.key)}${isOccupied ? " (ocupado)" : ""}`}
              aria-pressed={isStart || isEnd}
              className={`flex items-center justify-center rounded-xl font-mono text-xs tabular-nums transition ${
                compact ? "h-9" : "h-10"
              } ${cellStyle} disabled:cursor-not-allowed`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--brand-navy)]" />
            Selecionado
          </span>
          {unavailableDates.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)]" />
              <span className="line-through">Ocupado</span>
            </span>
          )}
        </div>

        <span className="font-mono font-medium tabular-nums text-[var(--ink-primary)]">
          {pickingCheckout && checkIn
            ? `Check-in ${formatDateBR(checkIn)} · escolha saída`
            : nights > 0
              ? `${formatDateBR(checkIn)} → ${formatDateBR(checkOut)} (${nights}d)`
              : "Escolha check-in e check-out"}
        </span>
      </div>

      {rangeNotice && (
        <p className="mt-2 rounded-lg bg-[var(--status-cleaning-bg)] px-3 py-2 text-xs text-[var(--status-cleaning-text)]">
          {rangeNotice}
        </p>
      )}
    </div>
  );
}
