"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  CalendarCheck2,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { setStoredAccessMode, type AccessMode } from "@/lib/access-mode";

interface AccessPortalClientProps {
  initialMode: AccessMode;
}

export default function AccessPortalClient({
  initialMode,
}: AccessPortalClientProps) {
  const router = useRouter();
  const [selectedMode, setSelectedMode] = useState<AccessMode>(initialMode);
  const [managerEmail, setManagerEmail] = useState("gestao@casamare.com.br");
  const [managerPassword, setManagerPassword] = useState("casamare");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleEnterGuest = (targetPath = "/") => {
    setSubmitting(true);
    setStoredAccessMode("guest");
    router.push(targetPath);
    router.refresh();
  };

  const handleEnterManager = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setStoredAccessMode("manager");
    router.push("/recepcao");
    router.refresh();
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--ink-primary)] lg:grid lg:grid-cols-12">
      <aside className="relative flex min-h-[250px] flex-col justify-between overflow-hidden bg-[#102831] px-6 py-7 text-white sm:min-h-[300px] sm:px-10 sm:py-9 lg:col-span-6 lg:min-h-screen lg:p-12 xl:p-16">
        <Image
          src="/images/hero-hotel.jpg"
          alt="Piscina de borda infinita da Casa Maré de frente para o mar ao pôr do sol"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0D1E24]/75 via-[#0D1E24]/45 to-[#0D1E24]/88" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-white/12 font-editorial text-base font-semibold text-white backdrop-blur-md">
              CM
            </span>
            <div>
              <p className="font-editorial text-lg font-semibold leading-none text-white">
                Casa Maré
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-white/75">
                Hotel Boutique · Natal
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/20"
          >
            Ver vitrine
          </Link>
        </div>

        <div className="relative z-10 mt-10 max-w-lg lg:mt-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E6C792]">
            Acesso Unificado
          </p>
          <h1 className="mt-3 font-editorial text-3xl font-medium leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-5xl">
            Duas perspectivas, a mesma hospitalidade.
          </h1>
          <p className="mt-4 hidden text-sm leading-relaxed text-white/85 sm:block sm:text-base">
            Explore a experiência completa de reserva como hóspede ou assuma o controle operacional da recepção em tempo real.
          </p>

          <div className="mt-8 hidden flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/15 pt-5 text-xs text-white/80 lg:flex">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#E6C792]" />
              Via Costeira, Natal (RN)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#E6C792]" />
              6 suítes autorais · Sincronização ao vivo
            </span>
          </div>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-4 py-8 sm:px-8 sm:py-12 lg:col-span-6 lg:px-12 xl:px-16">
        <div className="mx-auto w-full max-w-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--bg-surface)] px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-[var(--brand-navy)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
            <span>Ambiente de demonstração interativo</span>
          </div>

          <h2 className="mt-4 font-editorial text-2xl font-medium text-[var(--ink-primary)] sm:text-3xl">
            Selecione seu perfil de acesso
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Alterne entre as duas visões em 1 clique sempre que quiser testar a jornada completa.
          </p>

          <div
            role="tablist"
            aria-label="Selecionar modo de visualização"
            className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedMode === "guest"}
              onClick={() => setSelectedMode("guest")}
              className={`flex min-h-[88px] flex-col items-start justify-between rounded-2xl border p-4 text-left transition ${
                selectedMode === "guest"
                  ? "border-[var(--brand-navy)] bg-[var(--bg-surface)] ring-2 ring-[var(--brand-navy)]/15"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    selectedMode === "guest"
                      ? "bg-[var(--brand-navy)] text-white"
                      : "bg-[var(--bg-sand)] text-[var(--brand-navy)]"
                  }`}
                >
                  <Compass className="h-4 w-4" />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    selectedMode === "guest"
                      ? "bg-[var(--brand-navy)]/10 text-[var(--brand-navy)]"
                      : "bg-[var(--bg-sand)] text-[var(--ink-secondary)]"
                  }`}
                >
                  Usuário
                </span>
              </div>
              <div className="mt-3">
                <p className="font-editorial text-base font-medium text-[var(--ink-primary)]">
                  Visão Hóspede
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Vitrine de suítes, reservas e voucher
                </p>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={selectedMode === "manager"}
              onClick={() => setSelectedMode("manager")}
              className={`flex min-h-[88px] flex-col items-start justify-between rounded-2xl border p-4 text-left transition ${
                selectedMode === "manager"
                  ? "border-[var(--brand-navy)] bg-[var(--bg-surface)] ring-2 ring-[var(--brand-navy)]/15"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    selectedMode === "manager"
                      ? "bg-[var(--brand-navy)] text-white"
                      : "bg-[var(--bg-sand)] text-[var(--brand-navy)]"
                  }`}
                >
                  <KeyRound className="h-4 w-4" />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    selectedMode === "manager"
                      ? "bg-[var(--accent-gold)]/18 text-[var(--brand-navy)]"
                      : "bg-[var(--bg-sand)] text-[var(--ink-secondary)]"
                  }`}
                >
                  Operação
                </span>
              </div>
              <div className="mt-3">
                <p className="font-editorial text-base font-medium text-[var(--ink-primary)]">
                  Visão Gestor
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  Recepção, ocupação e governança
                </p>
              </div>
            </button>
          </div>

          <div className="hotel-shadow mt-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
            {selectedMode === "guest" ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand-navy)]/10 text-[var(--brand-navy)]">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-gold)]">
                      Identificação pronta
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                      Visitante / Hóspede
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      Navegação pública sem menus administrativos, focada em descoberta das suítes, calendário real e emissão de voucher.
                    </p>
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs text-[var(--ink-secondary)]">
                  <li className="flex items-center gap-2.5">
                    <CalendarCheck2 className="h-4 w-4 shrink-0 text-[var(--accent-olive)]" />
                    <span>Busca por datas reais com bloqueio automático de conflitos</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Search className="h-4 w-4 shrink-0 text-[var(--accent-olive)]" />
                    <span>Consulta pública de reservas e impressão de voucher</span>
                  </li>
                </ul>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleEnterGuest("/")}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-navy)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy-hover)] disabled:opacity-60"
                  >
                    <span>Entrar como Hóspede</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleEnterGuest("/consulta")}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--brand-navy)] disabled:opacity-60"
                  >
                    <Search className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                    <span>Ir direto para Consultar Reserva</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEnterManager} className="space-y-4">
                <div className="flex items-center gap-2.5 rounded-xl border border-[var(--accent-gold)]/30 bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                  <span>
                    Credenciais demo já preenchidas. Clique para abrir a recepção.
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="manager-email"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    E-mail corporativo
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-secondary)]" />
                    <input
                      id="manager-email"
                      type="email"
                      required
                      value={managerEmail}
                      onChange={(event) => setManagerEmail(event.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-4 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[var(--brand-navy)]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="manager-password"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Senha de acesso
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-secondary)]" />
                    <input
                      id="manager-password"
                      type={showPassword ? "text" : "password"}
                      required
                      value={managerPassword}
                      onChange={(event) =>
                        setManagerPassword(event.target.value)
                      }
                      className="min-h-[46px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-10 pr-12 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[var(--brand-navy)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Ocultar senha" : "Mostrar senha"
                      }
                      className="absolute right-1.5 top-1/2 inline-flex min-h-[38px] min-w-[38px] -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[var(--brand-navy)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy-hover)] disabled:opacity-60"
                  >
                    <span>Entrar como Gestor</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}
          </div>

          <p className="mt-6 text-center text-[11px] text-[var(--ink-secondary)]">
            Casa Maré · Projeto demonstrativo desenvolvido pela GS Group
          </p>
        </div>
      </main>
    </div>
  );
}
