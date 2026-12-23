"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BedDouble,
  Calendar,
  ChevronDown,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Users,
  Waves,
} from "lucide-react";
import {
  diffNights,
  formatBRL,
  formatShortDateBR,
  getOffsetDateKey,
  type RoomWithAvailability,
} from "@/lib/hotel-types";
import DateRangeCalendar from "./DateRangeCalendar";
import HotelHeader from "./HotelHeader";
import RoomCheckoutModal from "./RoomCheckoutModal";
import RoomPhoto from "./RoomPhoto";

interface HomeBookingClientProps {
  initialRooms: RoomWithAvailability[];
  initialCategories: string[];
}

const EXPERIENCE_PILLARS = [
  {
    number: "01",
    title: "Arquitetura costeira em pedra e madeira",
    description:
      "Brises naturais, ventilação cruzada da Via Costeira e ambientes desenhados para acolher a luz suave da manhã.",
  },
  {
    number: "02",
    title: "Café da manhã artesanal sem pressa",
    description:
      "Servido das 7h às 10h30 com tapiocas preparadas na hora, frutas frescas do litoral e café de torra especial.",
  },
  {
    number: "03",
    title: "Piscina de borda infinita ao entardecer",
    description:
      "Apenas seis acomodações na casa inteira garantem silêncio real, espreguiçadeiras sempre livres e vista limpa do oceano.",
  },
  {
    number: "04",
    title: "Concierge direto e reserva transparente",
    description:
      "Sem intermediários: disponibilidade real em tempo real, voucher emitido na hora e atendimento humano pelo WhatsApp.",
  },
] as const;

export default function HomeBookingClient({
  initialRooms,
  initialCategories,
}: HomeBookingClientProps) {
  const [checkIn, setCheckIn] = useState(() => getOffsetDateKey(1));
  const [checkOut, setCheckOut] = useState(() => getOffsetDateKey(3));
  const [guests, setGuests] = useState(2);
  const [category, setCategory] = useState("all");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [rooms, setRooms] = useState<RoomWithAvailability[]>(initialRooms);
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [nights, setNights] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedRoom, setSelectedRoom] = useState<RoomWithAvailability | null>(
    null
  );

  const calendarBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!calendarOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        calendarBoxRef.current &&
        !calendarBoxRef.current.contains(event.target as Node)
      ) {
        setCalendarOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCalendarOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [calendarOpen]);

  const fetchRooms = useCallback(
    async (params: {
      checkIn: string;
      checkOut: string;
      guests: number;
      category: string;
      availableOnly: boolean;
    }) => {
      setLoading(true);
      setSearchError(null);
      const query = new URLSearchParams();
      if (params.checkIn && params.checkOut) {
        query.set("checkIn", params.checkIn);
        query.set("checkOut", params.checkOut);
      }
      query.set("guests", String(params.guests));
      if (params.category !== "all") {
        query.set("category", params.category);
      }
      if (params.availableOnly) {
        query.set("availableOnly", "true");
      }

      try {
        const response = await fetch(`/api/rooms?${query.toString()}`, {
          cache: "no-store",
        });
        const data = (await response.json()) as {
          rooms?: RoomWithAvailability[];
          categories?: string[];
          filters?: { nights: number | null };
          error?: string;
        };

        if (!response.ok) {
          setSearchError(data.error || "Não foi possível consultar as datas.");
          return;
        }

        if (Array.isArray(data.rooms)) setRooms(data.rooms);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        setNights(data.filters?.nights ?? null);
      } catch {
        setSearchError("Erro de conexão ao consultar disponibilidade.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchRooms({
      checkIn,
      checkOut,
      guests,
      category,
      availableOnly,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!checkIn || !checkOut) {
      setSearchError("Selecione as datas de check-in e check-out no calendário.");
      setCalendarOpen(true);
      return;
    }
    setCalendarOpen(false);
    void fetchRooms({ checkIn, checkOut, guests, category, availableOnly });
    const el = document.getElementById("suites");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    void fetchRooms({
      checkIn,
      checkOut,
      guests,
      category: nextCategory,
      availableOnly,
    });
  };

  const handleToggleAvailableOnly = () => {
    const next = !availableOnly;
    setAvailableOnly(next);
    void fetchRooms({
      checkIn,
      checkOut,
      guests,
      category,
      availableOnly: next,
    });
  };

  const selectedNights = useMemo(
    () => (checkIn && checkOut ? diffNights(checkIn, checkOut) : 0),
    [checkIn, checkOut]
  );

  const featuredRoom = useMemo(() => {
    if (rooms.length === 0) return null;
    return (
      rooms.find((r) => r.featured && r.available) ??
      rooms.find((r) => r.featured) ??
      rooms[0]
    );
  }, [rooms]);

  const secondaryRooms = useMemo(() => {
    if (!featuredRoom) return rooms;
    return rooms.filter((r) => r.id !== featuredRoom.id);
  }, [rooms, featuredRoom]);

  const availableCount = rooms.filter((r) => r.available).length;

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <HotelHeader activePage="home" transparentOverHero />

      <main>
        <section className="relative flex min-h-[86svh] flex-col justify-end overflow-visible bg-[#0F2630] text-white">
          <div className="absolute inset-0 overflow-hidden">
            <Image
              src="/images/hero-hotel.jpg"
              alt="Piscina de borda infinita do Casa Maré Hotel Boutique ao pôr do sol frente ao mar"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-[#0A1A21]/65 via-[#0A1A21]/28 to-[#0A1A21]/82"
            />
          </div>

          <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-4 pb-10 pt-28 sm:px-6 sm:pb-14 sm:pt-32">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-4 py-1.5 text-xs font-medium tracking-[0.06em] text-[#F8EBDA] backdrop-blur-md">
                <Waves className="h-3.5 w-3.5 text-[#E4C28E]" />
                <span>Via Costeira · Natal, RN · Seis Suítes Autorais</span>
              </p>

              <h1 className="mt-5 font-editorial text-[clamp(2.3rem,5.4vw,4.3rem)] font-normal leading-[1.04] text-white">
                O ritmo calmo do Atlântico, a poucos passos da areia.
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base lg:text-lg">
                Um refúgio boutique pé na areia com arquitetura em pedra e madeira, café da manhã artesanal e reserva direta em tempo real.
              </p>
            </div>

            <div ref={calendarBoxRef} className="relative mt-8 sm:mt-10">
              <form
                onSubmit={handleSearchSubmit}
                className="rounded-2xl border border-white/30 bg-white/92 p-3 text-[var(--ink-primary)] shadow-[0_24px_60px_rgba(8,22,28,0.35)] backdrop-blur-xl sm:p-4"
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center">
                  <button
                    type="button"
                    onClick={() => setCalendarOpen((prev) => !prev)}
                    aria-expanded={calendarOpen}
                    className="flex min-h-[54px] w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-left transition hover:border-[var(--brand-navy)] md:col-span-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-sand)] text-[var(--accent-gold)]">
                        <Calendar className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                          Período da estada
                        </p>
                        <p className="mt-0.5 truncate font-mono text-xs font-semibold tabular-nums text-[var(--ink-primary)] sm:text-sm">
                          {checkIn && checkOut
                            ? `${formatShortDateBR(checkIn)} → ${formatShortDateBR(checkOut)} · ${selectedNights}d`
                            : checkIn
                              ? `${formatShortDateBR(checkIn)} → escolher saída`
                              : "Selecionar datas"}
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--ink-secondary)] transition-transform ${
                        calendarOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div className="flex min-h-[54px] items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 md:col-span-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-sand)] text-[var(--accent-gold)]">
                        <Users className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                          Hóspedes
                        </p>
                        <p className="font-mono text-sm font-semibold tabular-nums text-[var(--ink-primary)]">
                          {guests} {guests === 1 ? "adulto" : "hóspedes"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        disabled={guests <= 1}
                        aria-label="Diminuir hóspedes"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)] disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.min(4, g + 1))}
                        disabled={guests >= 4}
                        aria-label="Aumentar hóspedes"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)] disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy-hover)] disabled:opacity-60 md:col-span-3"
                  >
                    {loading ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    <span>Buscar suítes</span>
                  </button>
                </div>

                {searchError && (
                  <p className="mt-2.5 text-xs font-medium text-[var(--status-maintenance-text)]">
                    {searchError}
                  </p>
                )}
              </form>

              {calendarOpen && (
                <div className="mt-2.5 w-full max-w-md rounded-2xl shadow-2xl md:absolute md:left-0 md:top-full md:z-30">
                  <DateRangeCalendar
                    checkIn={checkIn}
                    checkOut={checkOut}
                    onChange={(nextIn, nextOut) => {
                      setCheckIn(nextIn);
                      setCheckOut(nextOut);
                      setSearchError(null);
                      if (nextIn && nextOut) {
                        setCalendarOpen(false);
                      }
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          id="suites"
          aria-labelledby="suites-heading"
          className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="min-w-0 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                Coleção de Acomodações
              </p>
              <h2
                id="suites-heading"
                className="mt-2 font-editorial text-3xl font-normal text-[var(--ink-primary)] sm:text-4xl"
              >
                Seis suítes desenhadas para o silêncio
              </h2>
              <p className="mt-2.5 text-sm text-[var(--ink-secondary)]">
                Mostrando{" "}
                <strong className="font-semibold tabular-nums text-[var(--ink-primary)]">
                  {availableCount}
                </strong>{" "}
                de{" "}
                <strong className="font-semibold tabular-nums text-[var(--ink-primary)]">
                  {rooms.length}
                </strong>{" "}
                acomodações disponíveis
                {nights
                  ? ` · ${nights} diária${nights > 1 ? "s" : ""} (${formatShortDateBR(checkIn)} a ${formatShortDateBR(checkOut)}) · ${guests} hósp.`
                  : ""}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div
                role="tablist"
                aria-label="Filtrar por categoria"
                className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "all"}
                  onClick={() => handleCategoryChange("all")}
                  className={`min-h-[42px] shrink-0 rounded-full border px-4 text-xs font-semibold transition sm:min-h-[38px] ${
                    category === "all"
                      ? "border-[var(--brand-navy)] bg-[var(--brand-navy)] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  Todas
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={category === cat}
                    onClick={() => handleCategoryChange(cat)}
                    className={`min-h-[42px] shrink-0 rounded-full border px-4 text-xs font-semibold transition sm:min-h-[38px] ${
                      category === cat
                        ? "border-[var(--brand-navy)] bg-[var(--brand-navy)] text-white"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={availableOnly}
                onClick={handleToggleAvailableOnly}
                className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full border px-4 text-xs font-semibold transition sm:min-h-[38px] ${
                  availableOnly
                    ? "border-[var(--accent-olive)] bg-[var(--status-available-bg)] text-[var(--status-available-text)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    availableOnly
                      ? "bg-[var(--accent-olive)]"
                      : "bg-[var(--border-strong)]"
                  }`}
                />
                <span>Apenas disponíveis</span>
              </button>
            </div>
          </div>

          {rooms.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
              <p className="font-editorial text-xl text-[var(--ink-primary)]">
                Nenhuma suíte encontrada para os filtros selecionados.
              </p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Experimente alterar as datas no calendário ou exibir todas as categorias.
              </p>
            </div>
          ) : (
            <div
              className={`mt-10 space-y-10 ${
                loading ? "opacity-60 transition-opacity" : ""
              }`}
            >
              {featuredRoom && (
                <article className="group hotel-shadow grid grid-cols-1 overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:grid-cols-12">
                  <div className="relative lg:col-span-7">
                    <RoomPhoto
                      slug={featuredRoom.slug}
                      name={featuredRoom.name}
                      category={featuredRoom.category}
                      viewType={featuredRoom.viewType}
                      areaSqm={featuredRoom.areaSqm}
                      aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[420px]"
                      sizes="(max-width: 1024px) 100vw, 58vw"
                    />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#12262D]/70 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[#F6E4C8] backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5 text-[#E4C28E]" />
                      <span>Destaque da Casa</span>
                    </span>
                  </div>

                  <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
                          {featuredRoom.category}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            featuredRoom.available
                              ? "border-[var(--status-available-border)] bg-[var(--status-available-bg)] text-[var(--status-available-text)]"
                              : "border-[var(--status-cleaning-border)] bg-[var(--status-cleaning-bg)] text-[var(--status-cleaning-text)]"
                          }`}
                        >
                          {featuredRoom.available
                            ? "Disponível nas datas"
                            : featuredRoom.unavailableReason || "Indisponível"}
                        </span>
                      </div>

                      <h3 className="mt-3 font-editorial text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl">
                        {featuredRoom.name}
                      </h3>

                      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {featuredRoom.description}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[var(--border-subtle)] py-4 text-xs text-[var(--ink-secondary)]">
                        <span className="inline-flex items-center gap-2">
                          <Maximize2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                          <span className="tabular-nums">
                            {featuredRoom.areaSqm} m²
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                          <span>Até {featuredRoom.maxGuests} hóspedes</span>
                        </span>
                        <span className="col-span-2 inline-flex items-center gap-2">
                          <BedDouble className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                          <span>{featuredRoom.bedType}</span>
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {featuredRoom.amenities.slice(0, 4).map((item) => (
                          <span
                            key={item}
                            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-[11px] text-[var(--ink-secondary)]"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                            Diária
                          </p>
                          <p className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                            {formatBRL(featuredRoom.pricePerNightCents)}
                            <span className="font-sans text-xs font-normal text-[var(--ink-secondary)]">
                              {" "}
                              / noite
                            </span>
                          </p>
                        </div>

                        {featuredRoom.quote && (
                          <div className="text-right">
                            <p className="text-[11px] text-[var(--ink-secondary)]">
                              {featuredRoom.quote.nights} diária
                              {featuredRoom.quote.nights > 1 ? "s" : ""} + 10%
                              taxa
                            </p>
                            <p className="font-mono text-base font-semibold tabular-nums text-[var(--accent-olive)]">
                              {formatBRL(featuredRoom.quote.totalCents)}
                            </p>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedRoom(featuredRoom)}
                        className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-navy)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy-hover)]"
                      >
                        <span>
                          {featuredRoom.available
                            ? "Reservar esta suíte"
                            : "Ver calendário da suíte"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              )}

              {secondaryRooms.length > 0 && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {secondaryRooms.map((room) => (
                    <article
                      key={room.id}
                      className="group hotel-shadow flex min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition hover:border-[var(--border-strong)]"
                    >
                      <div className="min-w-0">
                        <div className="relative">
                          <RoomPhoto
                            slug={room.slug}
                            name={room.name}
                            category={room.category}
                            viewType={room.viewType}
                            areaSqm={room.areaSqm}
                          />

                          <span
                            className={`absolute left-3.5 top-3.5 rounded-full border px-3 py-1 text-[11px] font-semibold backdrop-blur-md ${
                              room.available
                                ? "border-white/30 bg-white/88 text-[var(--status-available-text)]"
                                : "border-[var(--status-cleaning-border)] bg-[var(--status-cleaning-bg)]/95 text-[var(--status-cleaning-text)]"
                            }`}
                          >
                            {room.available
                              ? "Disponível"
                              : room.unavailableReason || "Indisponível"}
                          </span>
                        </div>

                        <div className="p-5">
                          <h3 className="font-editorial text-xl font-medium text-[var(--ink-primary)]">
                            {room.name}
                          </h3>

                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            {room.description}
                          </p>

                          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-[var(--border-subtle)] py-3 text-xs text-[var(--ink-secondary)]">
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                              Até {room.maxGuests} hósp.
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <BedDouble className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                              <span className="truncate">{room.bedType}</span>
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {room.amenities.slice(0, 3).map((item) => (
                              <span
                                key={item}
                                className="rounded-full bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] text-[var(--ink-secondary)]"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-sand)]/35 p-5">
                        <div className="flex items-end justify-between gap-3">
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
                              Diária
                            </p>
                            <p className="font-mono text-lg font-semibold tabular-nums text-[var(--ink-primary)]">
                              {formatBRL(room.pricePerNightCents)}
                              <span className="font-sans text-xs font-normal text-[var(--ink-secondary)]">
                                {" "}
                                / noite
                              </span>
                            </p>
                          </div>

                          {room.quote && (
                            <div className="text-right">
                              <p className="text-[11px] text-[var(--ink-secondary)]">
                                {room.quote.nights}d + 10% taxa
                              </p>
                              <p className="font-mono text-sm font-semibold tabular-nums text-[var(--accent-olive)]">
                                {formatBRL(room.quote.totalCents)}
                              </p>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedRoom(room)}
                          className={`mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                            room.available
                              ? "bg-[var(--brand-navy)] text-white hover:bg-[var(--brand-navy-hover)]"
                              : "border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--brand-navy)]"
                          }`}
                        >
                          <span>
                            {room.available
                              ? "Ver detalhes e reservar"
                              : "Ver agenda da suíte"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <section
          id="experiencia"
          className="scroll-mt-24 border-y border-[var(--border-subtle)] bg-[var(--bg-sand)]/50"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                  A Experiência Casa Maré
                </p>
                <h2 className="mt-2 font-editorial text-3xl font-normal leading-tight text-[var(--ink-primary)] sm:text-4xl">
                  Luxo silencioso, luz natural e tempo desacelerado.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Cada detalhe da casa foi pensado para fugir do ritmo apressado dos grandes resorts: poucos hóspedes, atendimento pelo nome e vista constante do Atlântico.
                </p>

                <div className="relative mt-6 aspect-[16/10] overflow-hidden rounded-3xl border border-[var(--border-subtle)]">
                  <Image
                    src="/images/master-piscina-privativa.jpg"
                    alt="Deck e piscina privativa no Casa Maré Hotel Boutique"
                    fill
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                {EXPERIENCE_PILLARS.map((pillar) => (
                  <div
                    key={pillar.number}
                    className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 hotel-shadow"
                  >
                    <span className="font-mono text-xs font-semibold text-[var(--accent-gold)]">
                      {pillar.number}
                    </span>
                    <div className="mt-2 h-px w-8 bg-[var(--accent-gold)]/60" />
                    <h3 className="mt-4 font-editorial text-xl font-medium text-[var(--ink-primary)]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="no-print border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-9 text-xs text-[var(--ink-secondary)] sm:flex-row sm:items-center sm:px-6">
          <div className="space-y-1.5">
            <p className="font-editorial text-lg font-medium text-[var(--ink-primary)]">
              Casa Maré · Hotel Boutique
            </p>
            <p className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              Av. Senador Dinarte Mariz, 4820 · Via Costeira, Natal (RN)
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex flex-wrap items-center gap-4 font-medium">
              <Link href="/consulta" className="hover:text-[var(--ink-primary)]">
                Consultar Reserva
              </Link>
              <Link href="/entrar" className="hover:text-[var(--ink-primary)]">
                Entrar / Trocar modo
              </Link>
            </div>
            <p className="text-[11px] text-[var(--ink-secondary)]/80">
              Projeto demonstrativo desenvolvido pela GS Group
            </p>
          </div>
        </div>
      </footer>

      <RoomCheckoutModal
        room={selectedRoom}
        initialCheckIn={checkIn}
        initialCheckOut={checkOut}
        initialGuests={guests}
        onClose={() => setSelectedRoom(null)}
        onReservationCreated={() =>
          void fetchRooms({ checkIn, checkOut, guests, category, availableOnly })
        }
      />
    </div>
  );
}
