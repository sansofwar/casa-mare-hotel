"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Printer,
  Users,
} from "lucide-react";
import {
  formatBRL,
  formatDateBR,
  RESERVATION_STATUS_META,
  type ReservationRecord,
} from "@/lib/hotel-types";

interface VoucherCardProps {
  reservation: ReservationRecord;
  showLookupShortcut?: boolean;
}

export default function VoucherCard({
  reservation,
  showLookupShortcut = false,
}: VoucherCardProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const statusMeta = RESERVATION_STATUS_META[reservation.status];

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(reservation.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="print-only-card overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hotel-shadow">
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-sand)]/70 px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent-gold)]/50 bg-[var(--bg-surface)] font-editorial text-sm font-semibold text-[var(--brand-navy)]">
                CM
              </span>
              <div>
                <p className="font-editorial text-lg font-semibold leading-none text-[var(--ink-primary)]">
                  Casa Maré
                </p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  Av. Senador Dinarte Mariz, 4820 · Via Costeira, Natal (RN)
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-base font-semibold tracking-wide text-[var(--ink-primary)] sm:text-lg">
                {reservation.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copiar código da reserva"
                className="no-print inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 font-mono text-[11px] text-[var(--ink-secondary)] transition hover:border-[var(--brand-navy)] hover:text-[var(--ink-primary)]"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--accent-olive)]" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-7">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-gold)]">
              Acomodação
            </p>
            <p className="mt-1 font-editorial text-lg font-semibold text-[var(--ink-primary)]">
              {reservation.room.name}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {reservation.room.category} · {reservation.room.areaSqm} m² ·{" "}
              {reservation.room.bedType}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-gold)]">
              Hóspede Titular
            </p>
            <p className="mt-1 font-semibold text-[var(--ink-primary)]">
              {reservation.guestName}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {reservation.guestEmail}
            </p>
            <p className="mt-0.5 font-mono text-xs text-[var(--ink-secondary)]">
              {reservation.guestPhone}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:grid-cols-3">
          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Check-in (15h)
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                {formatDateBR(reservation.checkIn)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Check-out (12h)
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                {formatDateBR(reservation.checkOut)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                Estada
              </p>
              <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                {reservation.nights} diária{reservation.nights > 1 ? "s" : ""} ·{" "}
                {reservation.guestsCount} hósp.
              </p>
            </div>
          </div>
        </div>

        {reservation.notes && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sand)]/40 px-4 py-3 text-xs text-[var(--ink-secondary)]">
            <strong className="font-semibold text-[var(--ink-primary)]">
              Observações:
            </strong>{" "}
            {reservation.notes}
          </div>
        )}

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between text-[var(--ink-secondary)]">
              <span>
                {reservation.nights} diária{reservation.nights > 1 ? "s" : ""} x{" "}
                {formatBRL(reservation.room.pricePerNightCents)}
              </span>
              <span className="font-mono tabular-nums">
                {formatBRL(reservation.subtotalCents)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[var(--ink-secondary)]">
              <span>Taxa de serviço (10%)</span>
              <span className="font-mono tabular-nums">
                {formatBRL(reservation.serviceFeeCents)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[var(--accent-olive)]">
              <span>Café da manhã artesanal</span>
              <span className="text-xs font-semibold uppercase tracking-wider">
                Incluso
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-semibold text-[var(--ink-primary)]">
              <span>Total da estada</span>
              <span className="font-mono text-lg tabular-nums">
                {formatBRL(reservation.totalCents)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-[var(--ink-secondary)]">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
          <p>
            Apresente este voucher na recepção. Check-in a partir das 15h, check-out até 12h e café da manhã servido das 7h às 10h30. Cancelamento gratuito até 48h antes da chegada.
          </p>
        </div>

        <div className="no-print flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--brand-navy-hover)]"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir / Salvar Voucher (PDF)</span>
          </button>

          <a
            href={reservation.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--accent-olive)] bg-[var(--status-available-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--status-available-text)] transition hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Confirmar no WhatsApp</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {showLookupShortcut && (
            <Link
              href={`/consulta?code=${encodeURIComponent(reservation.code)}`}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)]"
            >
              <span>Abrir na Consulta Pública</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
