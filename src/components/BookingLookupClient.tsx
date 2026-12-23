"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import type { ReservationRecord } from "@/lib/hotel-types";
import HotelHeader from "./HotelHeader";
import VoucherCard from "./VoucherCard";

interface BookingLookupClientProps {
  initialCode?: string;
}

const DEMO_CODES = [
  { code: "RES-2026-0001", label: "RES-2026-0001 (Hospedado)" },
  { code: "RES-2026-0003", label: "RES-2026-0003 (Confirmada)" },
  { code: "RES-2026-0006", label: "RES-2026-0006 (Finalizada)" },
] as const;

export default function BookingLookupClient({
  initialCode = "",
}: BookingLookupClientProps) {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reservation, setReservation] = useState<ReservationRecord | null>(null);

  const searchReservation = useCallback(async (rawCode: string) => {
    const trimmed = rawCode.trim().toUpperCase();
    if (!trimmed) {
      setError("Informe o código da reserva (ex.: RES-2026-0001).");
      setReservation(null);
      return;
    }

    setCodeInput(trimmed);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/reservations/${encodeURIComponent(trimmed)}`,
        { cache: "no-store" }
      );
      const data = (await response.json()) as {
        reservation?: ReservationRecord;
        error?: string;
      };

      if (!response.ok || !data.reservation) {
        setReservation(null);
        setError(data.error || "Reserva não encontrada.");
        return;
      }

      setReservation(data.reservation);
    } catch {
      setReservation(null);
      setError("Falha de conexão ao consultar a reserva.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      void searchReservation(initialCode);
    }
  }, [initialCode, searchReservation]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void searchReservation(codeInput);
  };

  const stepIndex =
    !reservation || reservation.status === "CANCELLED"
      ? -1
      : reservation.status === "CONFIRMED"
        ? 0
        : reservation.status === "CHECKED_IN"
          ? 1
          : 2;

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <HotelHeader activePage="consulta" />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="no-print">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            Portal do Hóspede
          </p>
          <h1 className="mt-1 font-editorial text-3xl font-medium text-[var(--ink-primary)] sm:text-4xl">
            Consultar reserva e voucher
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
            Digite o código da sua reserva para acompanhar o status em tempo real, conferir as datas e imprimir o voucher.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hotel-shadow sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-secondary)]" />
                <input
                  type="text"
                  value={codeInput}
                  onChange={(event) => setCodeInput(event.target.value)}
                  aria-label="Código da reserva"
                  placeholder="Ex.: RES-2026-0001"
                  className="min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-4 font-mono text-sm uppercase text-[var(--ink-primary)] outline-none focus:border-[var(--brand-navy)]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy-hover)] disabled:opacity-60"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span>Buscar reserva</span>
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--ink-secondary)]">
                Testar agora:
              </span>
              {DEMO_CODES.map((demo) => (
                <button
                  key={demo.code}
                  type="button"
                  onClick={() => void searchReservation(demo.code)}
                  className="min-h-[36px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)]"
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </form>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--status-maintenance-border)] bg-[var(--status-maintenance-bg)] px-4 py-3 text-sm text-[var(--status-maintenance-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}
        </div>

        {reservation && (
          <div className="mt-8 space-y-6">
            <div className="no-print rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              {reservation.status === "CANCELLED" ? (
                <div className="flex items-center gap-3 text-sm text-[var(--status-maintenance-text)]">
                  <XCircle className="h-5 w-5 shrink-0" />
                  <p>
                    Esta reserva foi cancelada. Caso precise reagendar, entre em contato com a recepção pelo WhatsApp abaixo.
                  </p>
                </div>
              ) : (
                <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { title: "Reserva confirmada", desc: "Voucher emitido" },
                    { title: "Check-in realizado", desc: "Estada em andamento" },
                    { title: "Check-out concluído", desc: "Estada finalizada" },
                  ].map((step, idx) => {
                    const reached = idx <= stepIndex;
                    return (
                      <li
                        key={step.title}
                        className={`flex items-center gap-3 rounded-xl border p-3.5 ${
                          reached
                            ? "border-[var(--status-available-border)] bg-[var(--status-available-bg)]/70"
                            : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-70"
                        }`}
                      >
                        <CheckCircle2
                          className={`h-5 w-5 shrink-0 ${
                            reached
                              ? "text-[var(--accent-olive)]"
                              : "text-[var(--border-strong)]"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--ink-primary)]">
                            {step.title}
                          </p>
                          <p className="text-[11px] text-[var(--ink-secondary)]">
                            {step.desc}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <VoucherCard reservation={reservation} />
          </div>
        )}
      </main>
    </div>
  );
}
