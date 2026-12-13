import Link from "next/link";
import { MapPin } from "lucide-react";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { PlaceArt } from "./PlaceArt";
import type { Place } from "@/lib/types";

export type CardPlace = Place & { distanceKm?: number; openNow?: boolean };

export const placeHref = (p: Place) => `/place/${p.id}`;

export function OpenBadge({ open }: { open?: boolean }) {
  if (open === undefined) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-[12.5px] font-semibold ${open ? "text-forest-deep" : "text-terracotta-deep"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${open ? "bg-forest" : "bg-terracotta"}`} aria-hidden="true" />
      {open ? "Open now" : "Closed now"}
    </span>
  );
}

export function PlaceCard({ p, compact = false }: { p: CardPlace; compact?: boolean }) {
  const blurb = p.description || (p.cuisine ? `Serves ${p.cuisine}.` : undefined);
  return (
    <Link
      href={placeHref(p)}
      className="group block overflow-hidden rounded-[var(--radius-card)] border border-line bg-sheet transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
    >
      <PlaceArt place={p} className={compact ? "aspect-[16/10]" : "aspect-[4/3]"} />
      <div className="space-y-1 p-3.5">
        <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-ink-soft">
          <span className="truncate capitalize">{CATEGORY_BY_ID[p.category].short} · {p.kind}</span>
          <OpenBadge open={p.openNow} />
        </div>
        <h3 className="display truncate text-[19px] font-semibold leading-tight text-pine">{p.name}</h3>
        <p className="meta flex items-center gap-1 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {p.distanceKm != null && <span className="tabular">{p.distanceKm.toFixed(1)} km</span>}
          {p.distanceKm != null && p.address && " · "}
          <span className="truncate">{p.address ?? (p.distanceKm == null ? "Address not listed" : "")}</span>
        </p>
        {!compact && blurb && <p className="line-clamp-2 text-[14px] text-ink-soft">{blurb}</p>}
      </div>
    </Link>
  );
}
