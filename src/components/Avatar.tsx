"use client";
import { useMemo } from "react";
import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";
import { useT } from "./Lang";

export type Person = { name: string; hue: number; id?: string };

/** A drawn face (Notionists by Zoish, CC0), the same for a person everywhere, on a tint from their hue. */
export function Avatar({ p, size = 32, ring = true }: { p: Person; size?: number; ring?: boolean }) {
  const t = useT();
  const seed = p.id || p.name || "guest";
  const src = useMemo(() => createAvatar(notionists, { seed, size: 96, backgroundColor: [hslHex(p.hue, 70, 86)] }).toDataUri(), [seed, p.hue]);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- an inline SVG data URI, nothing for next/image to optimise
    <img
      src={src}
      alt=""
      title={p.name || t("Guest")}
      width={size}
      height={size}
      className={`inline-block shrink-0 rounded-full ${ring ? "ring-2 ring-sheet" : ""}`}
      style={{ width: size, height: size }}
    />
  );
}

/** DiceBear wants hex without the hash. */
function hslHex(h: number, s: number, l: number) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
  };
  return f(0) + f(8) + f(4);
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
