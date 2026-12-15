"use client";
import { useT } from "./Lang";

export type Person = { name: string; hue: number; id?: string };

export function Avatar({ p, size = 32, ring = true }: { p: Person; size?: number; ring?: boolean }) {
  const t = useT();
  const initial = (p.name || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      title={p.name || t("Guest")}
      className={`inline-grid shrink-0 place-items-center rounded-full font-bold text-pine ${ring ? "ring-2 ring-sheet" : ""}`}
      style={{ width: size, height: size, fontSize: size * 0.42, background: `hsl(${p.hue} 38% 82%)` }}
    >
      {initial}
    </span>
  );
}

export function AvatarStack({ people, max = 4, size = 30 }: { people: Person[]; max?: number; size?: number }) {
  const t = useT();
  const shown = people.slice(0, max);
  const extra = people.length - shown.length;
  return (
    <span className="inline-flex items-center" aria-label={`${people.length === 1 ? t("{n} person", { n: 1 }) : t("{n} people", { n: people.length })}: ${people.map((p) => p.name || t("Guest")).join(t.lang === "fa" ? "، " : ", ")}`}>
      {shown.map((p, i) => (
        <span key={p.id ?? i} style={{ marginInlineStart: i ? -size * 0.3 : 0 }}>
          <Avatar p={p} size={size} />
        </span>
      ))}
      {extra > 0 && (
        <span className="ms-1.5 text-[13px] font-semibold text-ink-soft tabular">+{extra.toLocaleString(t.lang === "fa" ? "fa-IR" : "en-GB")}</span>
      )}
    </span>
  );
}
