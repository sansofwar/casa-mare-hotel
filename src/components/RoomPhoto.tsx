"use client";

import Image from "next/image";

const ROOM_IMAGE_MAP: Record<string, string> = {
  "quarto-jardim-standard": "/images/quarto-jardim-standard.jpg",
  "superior-varanda-brisa": "/images/superior-varanda-brisa.jpg",
  "suite-mar-panoramica": "/images/suite-mar-panoramica.jpg",
  "suite-familia-dunas": "/images/suite-familia-dunas.jpg",
  "master-piscina-privativa": "/images/master-piscina-privativa.jpg",
  "cobertura-mirante-sul": "/images/cobertura-mirante-sul.jpg",
};

interface RoomPhotoProps {
  slug: string;
  name: string;
  category: string;
  viewType: string;
  areaSqm: number;
  aspectClass?: string;
  priority?: boolean;
  sizes?: string;
  showBadges?: boolean;
}

export function getRoomImageSrc(slug: string): string {
  return ROOM_IMAGE_MAP[slug] ?? "/images/hero-hotel.jpg";
}

export default function RoomPhoto({
  slug,
  name,
  category,
  viewType,
  areaSqm,
  aspectClass = "aspect-[4/3]",
  priority = false,
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  showBadges = true,
}: RoomPhotoProps) {
  const src = getRoomImageSrc(slug);

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#14333E] ${aspectClass}`}
    >
      <Image
        src={src}
        alt={`${name} no Casa Maré Hotel Boutique`}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1E24]/60 via-transparent to-[#0D1E24]/15"
      />

      {showBadges && (
        <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-white/25 bg-white/88 px-3 py-1 text-[11px] font-semibold tracking-wide text-[var(--ink-primary)] backdrop-blur-md">
            {category}
          </span>
          <span className="rounded-full border border-white/20 bg-[#12262D]/68 px-3 py-1 font-mono text-[11px] tabular-nums text-white backdrop-blur-md">
            {areaSqm} m² · {viewType}
          </span>
        </div>
      )}
    </div>
  );
}
