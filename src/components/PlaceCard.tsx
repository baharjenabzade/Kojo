"use client";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { cuisineLabel, fmtKm, kindLabel, placeName } from "@/lib/i18n";
import { useT } from "./Lang";
import { PlaceArt } from "./PlaceArt";
import type { Place } from "@/lib/types";

export type CardPlace = Place & { distanceKm?: number; openNow?: boolean };

export const placeHref = (p: Place) => `/place/${p.id}`;

export function OpenBadge({ open }: { open?: boolean }) {
  const t = useT();
  if (open === undefined) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-[12.5px] font-semibold ${open ? "text-forest-deep" : "text-terracotta-deep"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${open ? "bg-forest" : "bg-terracotta"}`} aria-hidden="true" />
      {open ? t("Open now") : t("Closed now")}
    </span>
  );
}

export function PlaceCard({ p, compact = false }: { p: CardPlace; compact?: boolean }) {
  const t = useT();
  const blurb = p.description || (p.cuisine ? t("Serves {cuisine}.", { cuisine: cuisineLabel(p.cuisine, t.lang) }) : undefined);
  return (
    <Link
      href={placeHref(p)}
      className="group block overflow-hidden rounded-[var(--radius-card)] border border-line bg-sheet transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
    >
      <PlaceArt place={p} className={compact ? "aspect-[16/10]" : "aspect-[4/3]"} />
      <div className="space-y-1 p-3.5">
        <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-ink-soft">
          <span className="truncate capitalize">{t(CATEGORY_BY_ID[p.category].short)} · {kindLabel(p.kind, t.lang)}</span>
          <OpenBadge open={p.openNow} />
        </div>
        <h3 dir="auto" className="display truncate text-[19px] font-semibold leading-tight text-pine">{placeName(p, t.lang)}</h3>
        <p className="meta flex items-center gap-1 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {p.distanceKm != null && <span className="tabular">{fmtKm(p.distanceKm, t.lang)}</span>}
          {p.distanceKm != null && p.address && " · "}
          <span dir="auto" className="truncate">{p.address ?? (p.distanceKm == null ? t("Address not listed") : "")}</span>
        </p>
        {!compact && blurb && <p dir="auto" className="line-clamp-2 text-[14px] text-ink-soft">{blurb}</p>}
      </div>
    </Link>
  );
}
