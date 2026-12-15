"use client";
import { CITIES, CITY_COOKIE, type CityId } from "@/lib/cities";
import { useRouter } from "next/navigation";
import { useT } from "./Lang";

export function rememberCity(id: CityId) {
  document.cookie = `${CITY_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
}

/** Segmented city switch. Remembers the choice for the dashboard and new adventures. */
export function CityPicker({ value, onChange, light = false }: { value: CityId; onChange: (id: CityId) => void; light?: boolean }) {
  const t = useT();
  return (
    <div role="radiogroup" aria-label={t("City")} className={`inline-flex rounded-[12px] p-1 ${light ? "bg-pine/55 backdrop-blur-sm" : "border border-line bg-sheet"}`}>
      {CITIES.map((c) => {
        const on = c.id === value;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              rememberCity(c.id);
              onChange(c.id);
            }}
            className={`h-9 rounded-[9px] px-3.5 text-[14px] font-semibold transition-colors ${
              on ? (light ? "bg-sheet text-pine" : "bg-pine text-sheet") : light ? "text-sheet/85 hover:text-sheet" : "text-ink-soft hover:text-pine"
            }`}
          >
            {t(c.name)}
          </button>
        );
      })}
    </div>
  );
}

/** City switch for server-rendered pages: saves the choice, then re-renders the page. */
export function CityRefresh({ value, light }: { value: CityId; light?: boolean }) {
  const router = useRouter();
  return <CityPicker value={value} light={light} onChange={() => router.refresh()} />;
}
