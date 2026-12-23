"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftRight, LogIn, Menu, Search, X } from "lucide-react";
import { getStoredAccessMode, type AccessMode } from "@/lib/access-mode";

interface HotelHeaderProps {
  activePage: "home" | "consulta";
  transparentOverHero?: boolean;
}

export default function HotelHeader({
  activePage,
  transparentOverHero = false,
}: HotelHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [storedMode, setStoredMode] = useState<AccessMode | null>(null);

  useEffect(() => {
    setStoredMode(getStoredAccessMode());
  }, []);

  useEffect(() => {
    if (!transparentOverHero) return;
    const handleScroll = () => {
      setScrolled(window.scrollY > 44);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [transparentOverHero]);

  const isOverlay = transparentOverHero && !scrolled && !menuOpen;
  const accessLabel = storedMode ? "Trocar modo" : "Entrar";

  const linkStyle = (isActive: boolean) => {
    if (isOverlay) {
      return `rounded-full px-3.5 py-2 text-sm font-medium transition ${
        isActive
          ? "bg-white/16 text-white"
          : "text-white/85 hover:bg-white/12 hover:text-white"
      }`;
    }
    return `rounded-full px-3.5 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-[var(--bg-sand)] text-[var(--ink-primary)]"
        : "text-[var(--ink-secondary)] hover:bg-[var(--bg-sand)]/70 hover:text-[var(--ink-primary)]"
    }`;
  };

  return (
    <header
      className={`no-print z-40 w-full transition-all duration-300 ${
        transparentOverHero ? "fixed inset-x-0 top-0" : "sticky top-0"
      } ${
        isOverlay
          ? "border-b border-white/15 bg-gradient-to-b from-[#0D1E24]/55 to-transparent"
          : "border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/92 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-editorial text-base font-semibold transition ${
              isOverlay
                ? "border-white/30 bg-white/10 text-white backdrop-blur-sm"
                : "border-[var(--accent-gold)]/55 bg-[var(--bg-surface)] text-[var(--brand-navy)]"
            }`}
          >
            CM
          </span>
          <div className="min-w-0">
            <p
              className={`truncate font-editorial text-lg font-semibold leading-none transition ${
                isOverlay ? "text-white" : "text-[var(--ink-primary)]"
              }`}
            >
              Casa Maré
            </p>
            <p
              className={`mt-1 truncate text-[10px] uppercase tracking-[0.18em] transition ${
                isOverlay ? "text-white/75" : "text-[var(--ink-secondary)]"
              }`}
            >
              Via Costeira · Natal
            </p>
          </div>
        </Link>

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 md:flex"
        >
          <Link href="/#suites" className={linkStyle(activePage === "home")}>
            Suítes
          </Link>
          <Link href="/#experiencia" className={linkStyle(false)}>
            A Experiência
          </Link>
          <Link
            href="/consulta"
            className={linkStyle(activePage === "consulta")}
          >
            Consultar Reserva
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/entrar"
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              isOverlay
                ? "border-white/30 bg-white/12 text-white backdrop-blur-md hover:bg-white/20"
                : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--brand-navy)]"
            }`}
          >
            {storedMode ? (
              <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            ) : (
              <LogIn className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            )}
            <span>{accessLabel}</span>
          </Link>

          {activePage !== "home" && (
            <Link
              href="/#suites"
              className="inline-flex min-h-[40px] items-center rounded-full bg-[var(--brand-navy)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--brand-navy-hover)]"
            >
              Reservar
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="hotel-mobile-menu"
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition md:hidden ${
            isOverlay
              ? "border-white/25 bg-white/12 text-white backdrop-blur-md"
              : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
          }`}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div
          id="hotel-mobile-menu"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-5 shadow-xl md:hidden"
        >
          <nav aria-label="Menu mobile" className="flex flex-col gap-2.5">
            <Link
              href="/#suites"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[46px] items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)]"
            >
              <span>Suítes & Tarifas</span>
            </Link>
            <Link
              href="/#experiencia"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[46px] items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)]"
            >
              <span>A Experiência Casa Maré</span>
            </Link>
            <Link
              href="/consulta"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[46px] items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)]"
            >
              <span>Consultar Reserva</span>
              <Search className="h-4 w-4 text-[var(--accent-gold)]" />
            </Link>
            <Link
              href="/entrar"
              onClick={() => setMenuOpen(false)}
              className="mt-1 flex min-h-[48px] items-center justify-between rounded-xl bg-[var(--brand-navy)] px-4 py-3 text-sm font-semibold text-white"
            >
              <span>{accessLabel}</span>
              {storedMode ? (
                <ArrowLeftRight className="h-4 w-4 text-[var(--accent-gold)]" />
              ) : (
                <LogIn className="h-4 w-4 text-[var(--accent-gold)]" />
              )}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
