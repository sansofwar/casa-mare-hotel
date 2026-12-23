"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  BedDouble,
  CalendarCheck2,
  ExternalLink,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
  XCircle,
} from "lucide-react";
import { getStoredAccessMode, setStoredAccessMode } from "@/lib/access-mode";
import {
  formatBRL,
  formatShortDateBR,
  RESERVATION_STATUS_META,
  ROOM_STATUS_META,
  type AdminOverviewData,
  type ReservationStatusType,
  type RoomStatusType,
} from "@/lib/hotel-types";
import OccupancyTimeline from "./OccupancyTimeline";

const ROOM_STATUS_ORDER: RoomStatusType[] = [
  "AVAILABLE",
  "OCCUPIED",
  "CLEANING",
  "MAINTENANCE",
];

const RESERVATION_FILTERS: Array<{
  key: "ALL" | ReservationStatusType;
  label: string;
}> = [
  { key: "ALL", label: "Todas" },
  { key: "CONFIRMED", label: "Confirmadas" },
  { key: "CHECKED_IN", label: "Hospedados" },
  { key: "CHECKED_OUT", label: "Finalizadas" },
  { key: "CANCELLED", label: "Canceladas" },
];

export default function ReceptionDashboardClient() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [busyRoomId, setBusyRoomId] = useState<string | null>(null);
  const [busyReservationId, setBusyReservationId] = useState<string | null>(
    null
  );

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | ReservationStatusType
  >("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/overview", {
        cache: "no-store",
      });
      const json = (await response.json()) as AdminOverviewData & {
        error?: string;
      };
      if (!response.ok) {
        setError(json.error || "Não foi possível carregar os dados da recepção.");
        return;
      }
      setData(json);
    } catch {
      setError("Falha de conexão ao carregar o painel da recepção.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getStoredAccessMode() !== "manager") {
      router.replace("/entrar?modo=gestor");
      return;
    }
    setAuthorized(true);
    void loadOverview();
  }, [loadOverview, router]);

  const handleOpenStorefront = () => {
    setStoredAccessMode("guest");
    router.push("/");
    router.refresh();
  };

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((current) => (current === msg ? null : current));
    }, 3200);
  };

  const handleRoomStatusChange = async (
    roomId: string,
    nextStatus: RoomStatusType
  ) => {
    setBusyRoomId(roomId);
    setError(null);
    try {
      const response = await fetch(`/api/admin/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(json.error || "Não foi possível alterar o status do quarto.");
        return;
      }
      showToast(
        `Status da unidade atualizado para ${ROOM_STATUS_META[nextStatus].label}.`
      );
      await loadOverview();
    } catch {
      setError("Erro de rede ao atualizar status do quarto.");
    } finally {
      setBusyRoomId(null);
    }
  };

  const handleReservationStatusChange = async (
    reservationId: string,
    nextStatus: ReservationStatusType,
    code: string
  ) => {
    setBusyReservationId(reservationId);
    setError(null);
    try {
      const response = await fetch(`/api/admin/reservations/${reservationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(json.error || "Não foi possível atualizar a reserva.");
        return;
      }
      const actionLabel =
        nextStatus === "CHECKED_IN"
          ? "Check-in concluído"
          : nextStatus === "CHECKED_OUT"
            ? "Check-out concluído (quarto enviado para Limpeza)"
            : "Reserva cancelada";
      showToast(`${code}: ${actionLabel}.`);
      await loadOverview();
    } catch {
      setError("Erro de rede ao atualizar a reserva.");
    } finally {
      setBusyReservationId(null);
    }
  };

  const currentGuestByRoomId = useMemo(() => {
    const map = new Map<string, { guestName: string; checkOut: string; code: string }>();
    if (!data) return map;
    for (const res of data.reservations) {
      if (res.status === "CHECKED_IN") {
        map.set(res.roomId, {
          guestName: res.guestName,
          checkOut: res.checkOut,
          code: res.code,
        });
      }
    }
    return map;
  }, [data]);

  const filteredReservations = useMemo(() => {
    if (!data) return [];
    const term = searchTerm.trim().toLowerCase();
    return data.reservations.filter((res) => {
      if (statusFilter !== "ALL" && res.status !== statusFilter) return false;
      if (!term) return true;
      return (
        res.code.toLowerCase().includes(term) ||
        res.guestName.toLowerCase().includes(term) ||
        res.room.name.toLowerCase().includes(term)
      );
    });
  }, [data, statusFilter, searchTerm]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 text-sm text-[var(--ink-secondary)]">
        Verificando acesso da recepção...
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <header className="no-print sticky top-0 z-40 border-b border-white/12 bg-[var(--brand-navy)] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 font-editorial text-base font-semibold text-white">
              CM
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-editorial text-lg font-semibold leading-none text-white">
                  Casa Maré
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E6C792]/40 bg-[#E6C792]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F1D8AC]">
                  <ShieldCheck className="h-3 w-3" />
                  Operação
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-white/75">
                Modo Gestor · Recepção Casa Maré
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenStorefront}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Store className="h-3.5 w-3.5 text-[#E6C792]" />
              <span>Ver vitrine</span>
            </button>
            <Link
              href="/entrar"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--brand-navy)] transition hover:bg-white"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              <span>Trocar visão</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
              Operação · Recepção
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl">
              Painel da Recepção Casa Maré
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Controle de ocupação, mapa de governança em 1 clique e check-in/check-out sincronizados com o banco.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadOverview()}
            disabled={loading}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Atualizar dados</span>
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className="mt-5 rounded-xl border border-[var(--status-available-border)] bg-[var(--status-available-bg)] px-4 py-3 text-xs font-medium text-[var(--status-available-text)]"
          >
            {feedback}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[var(--status-maintenance-border)] bg-[var(--status-maintenance-bg)] px-4 py-3 text-xs font-medium text-[var(--status-maintenance-text)]"
          >
            {error}
          </div>
        )}

        {data && (
          <div className="mt-7 space-y-10">
            <section aria-label="Indicadores da operação">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="hotel-shadow rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                    <span>Taxa de Ocupação</span>
                    <BedDouble className="h-4 w-4 text-[var(--brand-navy)]" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {data.kpis.occupancyRatePercent}%
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)] tabular-nums">
                    {data.kpis.occupiedRooms} de {data.kpis.totalRooms} suítes ocupadas
                  </p>
                </div>

                <div className="hotel-shadow rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                    <span>Chegadas & Ativas</span>
                    <CalendarCheck2 className="h-4 w-4 text-[var(--accent-olive)]" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {data.kpis.activeReservationsCount} ativas
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)] tabular-nums">
                    {data.kpis.arrivalsTodayCount} chegada(s) hoje ·{" "}
                    {data.kpis.departuresTodayCount} saída(s)
                  </p>
                </div>

                <div className="hotel-shadow rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                    <span>Receita Prevista</span>
                    <Wallet className="h-4 w-4 text-[var(--accent-gold)]" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                    {formatBRL(data.kpis.expectedRevenueCents)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Reservas válidas com taxas
                  </p>
                </div>

                <div className="hotel-shadow rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                    <span>Quartos por Status</span>
                    <Sparkles className="h-4 w-4 text-[var(--accent-gold)]" />
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 font-mono text-[11px] tabular-nums">
                    <span className="rounded-md bg-[var(--status-available-bg)] px-2 py-1 text-[var(--status-available-text)]">
                      Disp: {data.roomsByStatus.AVAILABLE}
                    </span>
                    <span className="rounded-md bg-[var(--status-occupied-bg)] px-2 py-1 text-[var(--status-occupied-text)]">
                      Ocup: {data.roomsByStatus.OCCUPIED}
                    </span>
                    <span className="rounded-md bg-[var(--status-cleaning-bg)] px-2 py-1 text-[var(--status-cleaning-text)]">
                      Limp: {data.roomsByStatus.CLEANING}
                    </span>
                    <span className="rounded-md bg-[var(--status-maintenance-bg)] px-2 py-1 text-[var(--status-maintenance-text)]">
                      Manut: {data.roomsByStatus.MAINTENANCE}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <OccupancyTimeline
              rooms={data.rooms}
              reservations={data.reservations}
              busyReservationId={busyReservationId}
              onAction={(reservationId, nextStatus, code) => {
                void handleReservationStatusChange(
                  reservationId,
                  nextStatus,
                  code
                );
              }}
            />

            <section aria-labelledby="room-map-heading">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2
                    id="room-map-heading"
                    className="font-editorial text-xl font-semibold text-[var(--ink-primary)]"
                  >
                    Mapa de Quartos
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Altere o status operacional de cada suíte em 1 clique.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.rooms.map((room) => {
                  const statusMeta = ROOM_STATUS_META[room.status];
                  const activeGuest = currentGuestByRoomId.get(room.id);
                  const isBusy = busyRoomId === room.id;

                  return (
                    <article
                      key={room.id}
                      className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hotel-shadow"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-gold)]">
                              {room.category} · {room.areaSqm} m²
                            </p>
                            <h3 className="mt-0.5 truncate font-editorial text-lg font-semibold text-[var(--ink-primary)]">
                              {room.name}
                            </h3>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs">
                          {activeGuest ? (
                            <p className="text-[var(--ink-primary)]">
                              Hóspede:{" "}
                              <strong className="font-semibold">
                                {activeGuest.guestName}
                              </strong>{" "}
                              <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                                (saída {formatShortDateBR(activeGuest.checkOut)})
                              </span>
                            </p>
                          ) : (
                            <p className="text-[var(--ink-secondary)]">
                              {statusMeta.shortNote}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-1.5">
                        {ROOM_STATUS_ORDER.map((statusOption) => {
                          const selected = room.status === statusOption;
                          return (
                            <button
                              key={statusOption}
                              type="button"
                              disabled={isBusy || selected}
                              onClick={() =>
                                void handleRoomStatusChange(
                                  room.id,
                                  statusOption
                                )
                              }
                              className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                                selected
                                  ? ROOM_STATUS_META[statusOption].badgeClass
                                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--brand-navy)] hover:text-[var(--ink-primary)]"
                              } disabled:cursor-default`}
                            >
                              {ROOM_STATUS_META[statusOption].label}
                            </button>
                          );
                        })}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section aria-labelledby="reservations-heading">
              <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
                <div>
                  <h2
                    id="reservations-heading"
                    className="font-editorial text-xl font-semibold text-[var(--ink-primary)]"
                  >
                    Gestão de Reservas
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Check-in marca a suíte como Ocupado; Check-out envia automaticamente para Limpeza.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-secondary)]" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder="Buscar código ou hóspede..."
                      className="min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--brand-navy)] sm:w-56"
                    />
                  </div>

                  <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                    {RESERVATION_FILTERS.map((filter) => (
                      <button
                        key={filter.key}
                        type="button"
                        onClick={() => setStatusFilter(filter.key)}
                        className={`min-h-[40px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition ${
                          statusFilter === filter.key
                            ? "border-[var(--brand-navy)] bg-[var(--brand-navy)] text-white"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                        }`}
                      >
                        {filter.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="hidden overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hotel-shadow md:block">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-sand)]/55 text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                        <th className="px-4 py-3 font-semibold">Código</th>
                        <th className="px-4 py-3 font-semibold">Hóspede</th>
                        <th className="px-4 py-3 font-semibold">Suíte</th>
                        <th className="px-4 py-3 font-semibold">Período</th>
                        <th className="px-4 py-3 font-semibold">Total</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredReservations.map((res) => {
                        const meta = RESERVATION_STATUS_META[res.status];
                        const isBusy = busyReservationId === res.id;

                        return (
                          <tr
                            key={res.id}
                            className="transition hover:bg-[var(--bg-canvas)]/70"
                          >
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-[var(--ink-primary)]">
                              <Link
                                href={`/consulta?code=${encodeURIComponent(res.code)}`}
                                className="hover:underline"
                              >
                                {res.code}
                              </Link>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-semibold text-[var(--ink-primary)]">
                                {res.guestName}
                              </p>
                              <p className="font-mono text-[11px] text-[var(--ink-secondary)]">
                                {res.guestPhone}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-[var(--ink-primary)]">
                              {res.room.name}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono tabular-nums text-[var(--ink-secondary)]">
                              {formatShortDateBR(res.checkIn)} a{" "}
                              {formatShortDateBR(res.checkOut)} ({res.nights}d)
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                              {formatBRL(res.totalCents)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3.5 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {res.status === "CONFIRMED" && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        void handleReservationStatusChange(
                                          res.id,
                                          "CHECKED_IN",
                                          res.code
                                        )
                                      }
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[var(--brand-navy)] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[var(--brand-navy-hover)] disabled:opacity-50"
                                    >
                                      <LogIn className="h-3.5 w-3.5" />
                                      <span>Check-in</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        void handleReservationStatusChange(
                                          res.id,
                                          "CANCELLED",
                                          res.code
                                        )
                                      }
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--status-maintenance-border)] bg-[var(--status-maintenance-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-maintenance-text)] transition hover:opacity-85 disabled:opacity-50"
                                    >
                                      <XCircle className="h-3.5 w-3.5" />
                                      <span>Cancelar</span>
                                    </button>
                                  </>
                                )}

                                {res.status === "CHECKED_IN" && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleReservationStatusChange(
                                        res.id,
                                        "CHECKED_OUT",
                                        res.code
                                      )
                                    }
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[var(--accent-olive)] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                                  >
                                    <LogOut className="h-3.5 w-3.5" />
                                    <span>Check-out</span>
                                  </button>
                                )}

                                {(res.status === "CHECKED_OUT" ||
                                  res.status === "CANCELLED") && (
                                  <Link
                                    href={`/consulta?code=${encodeURIComponent(res.code)}`}
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                                  >
                                    <span>Voucher</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </Link>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-3 md:hidden">
                {filteredReservations.map((res) => {
                  const meta = RESERVATION_STATUS_META[res.status];
                  const isBusy = busyReservationId === res.id;

                  return (
                    <article
                      key={res.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hotel-shadow"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/consulta?code=${encodeURIComponent(res.code)}`}
                            className="font-mono text-sm font-semibold text-[var(--ink-primary)] hover:underline"
                          >
                            {res.code}
                          </Link>
                          <p className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                            {res.guestName}
                          </p>
                          <p className="font-mono text-xs text-[var(--ink-secondary)]">
                            {res.guestPhone}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                        <div>
                          <p className="text-[11px] text-[var(--ink-secondary)]">
                            Suíte
                          </p>
                          <p className="font-medium text-[var(--ink-primary)]">
                            {res.room.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-[var(--ink-secondary)]">
                            Total
                          </p>
                          <p className="font-mono font-semibold tabular-nums text-[var(--ink-primary)]">
                            {formatBRL(res.totalCents)}
                          </p>
                        </div>
                        <div className="col-span-2 border-t border-[var(--border-subtle)] pt-2 font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
                          {formatShortDateBR(res.checkIn)} a{" "}
                          {formatShortDateBR(res.checkOut)} · {res.nights} diária
                          {res.nights > 1 ? "s" : ""} · {res.guestsCount} hósp.
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {res.status === "CONFIRMED" && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleReservationStatusChange(
                                  res.id,
                                  "CHECKED_IN",
                                  res.code
                                )
                              }
                              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-navy)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              <LogIn className="h-4 w-4" />
                              <span>Check-in</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleReservationStatusChange(
                                  res.id,
                                  "CANCELLED",
                                  res.code
                                )
                              }
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--status-maintenance-border)] bg-[var(--status-maintenance-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--status-maintenance-text)] disabled:opacity-50"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Cancelar</span>
                            </button>
                          </>
                        )}

                        {res.status === "CHECKED_IN" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleReservationStatusChange(
                                res.id,
                                "CHECKED_OUT",
                                res.code
                              )
                            }
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-olive)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            <LogOut className="h-4 w-4" />
                            <span>Realizar Check-out</span>
                          </button>
                        )}

                        {(res.status === "CHECKED_OUT" ||
                          res.status === "CANCELLED") && (
                          <Link
                            href={`/consulta?code=${encodeURIComponent(res.code)}`}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                          >
                            <span>Abrir Voucher</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
