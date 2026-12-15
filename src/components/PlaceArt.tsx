"use client";
import { CategoryIcon } from "./CategoryIcon";
import { kindLabel, placeName } from "@/lib/i18n";
import { useT } from "./Lang";
import type { Place } from "@/lib/types";

const TONES: Record<Place["category"], [string, string]> = {
  cafe: ["#ede3d1", "#a55a3f"],
  restaurant: ["#f1c6a9", "#7d3f2a"],
  games: ["#dce5d9", "#263d35"],
  amusement: ["#f1c6a9", "#263d35"],
  culture: ["#ede3d1", "#263d35"],
  outdoors: ["#dce5d9", "#3d5a4f"],
  entertainment: ["#e9d9c2", "#7d3f2a"],
  gems: ["#263d35", "#f1c6a9"],
};

function seed(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) / 4294967296;
}

/** A real Wikimedia photo when OSM links one; otherwise a drawn map plate that never pretends to be a photo. */
export function PlaceArt({ place, className = "", sizes, priority = false }: { place: Place; className?: string; sizes?: string; priority?: boolean }) {
  const t = useT();
  if (place.image) {
    return (
      <figure className={`relative overflow-hidden bg-sand ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- remote Commons thumbnails, already sized */}
        <img
          src={place.image.url}
          alt={t("Photo of {name}", { name: placeName(place, t.lang) })}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          sizes={sizes}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <figcaption dir="ltr" className="absolute bottom-1.5 end-2 max-w-[70%] truncate rounded-md bg-ink/55 px-1.5 py-0.5 text-[10.5px] text-white/90">
          © {place.image.credit} · Wikimedia
        </figcaption>
      </figure>
    );
  }
  const [bg, fg] = TONES[place.category];
  const r = seed(place.id);
  const cx = 30 + r() * 140;
  const cy = 20 + r() * 80;
  return (
    <figure className={`relative overflow-hidden ${className}`} style={{ background: bg, color: fg }} aria-label={t("{kind} illustration, no photo on file", { kind: kindLabel(place.kind, t.lang) })}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse key={i} cx={cx} cy={cy} rx={14 + i * 16 + r() * 6} ry={9 + i * 11 + r() * 5} fill="none" stroke="currentColor" strokeOpacity={0.16} strokeWidth={1} transform={`rotate(${-18 + r() * 36} ${cx} ${cy})`} />
        ))}
        <path d={`M0 ${100 + r() * 20} C 60 ${80 + r() * 30}, 120 ${120 - r() * 30}, 200 ${90 + r() * 20}`} fill="none" stroke="currentColor" strokeOpacity={0.22} strokeWidth={2.5} strokeDasharray="1 6" strokeLinecap="round" />
      </svg>
      <span className="absolute inset-0 grid place-items-center">
        <CategoryIcon id={place.category} className="h-[34%] w-[34%] max-h-16 max-w-16" />
      </span>
    </figure>
  );
}
