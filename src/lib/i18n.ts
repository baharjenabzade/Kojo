import { FA } from "./fa";
import type { Place } from "./types";

/** Kojo speaks Farsi (default, right-to-left) and English. English strings are the keys. */
export type Lang = "fa" | "en";
export const LANG_COOKIE = "kojo_lang";
export const DEFAULT_LANG: Lang = "fa";
export const isLang = (v: unknown): v is Lang => v === "fa" || v === "en";
export const dirOf = (lang: Lang) => (lang === "fa" ? "rtl" : "ltr");
export const localeOf = (lang: Lang) => (lang === "fa" ? "fa-IR" : "en-GB");

type Vars = Record<string, string | number | null | undefined>;
export type T = (key: string, vars?: Vars) => string;

export const fmtNum = (n: number, lang: Lang, digits?: number) =>
  n.toLocaleString(localeOf(lang), digits == null ? undefined : { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function translate(lang: Lang, key: string, vars?: Vars) {
  const s = lang === "fa" ? (FA[key] ?? key) : key;
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => {
    const v = vars[k];
    return v == null ? "" : typeof v === "number" ? fmtNum(v, lang) : String(v);
  });
}

export const makeT = (lang: Lang): T => (key, vars) => translate(lang, key, vars);

export const fmtKm = (km: number, lang: Lang) => translate(lang, "{n} km", { n: fmtNum(km, lang, 1) });

/** Persian OSM names when reading in Farsi; English names (when mapped) otherwise. */
export const placeName = (p: Pick<Place, "name" | "nameLocal">, lang: Lang) => (lang === "fa" ? p.nameLocal || p.name : p.name);

const KINDS: Record<string, string> = {
  café: "کافه", restaurant: "رستوران", "fast food": "فست‌فود", "board game café": "کافه بردگیم", games: "فروشگاه بازی", amusement_arcade: "مرکز بازی",
  escape_game: "اتاق فرار", "theme park": "شهربازی", zoo: "باغ‌وحش", aquarium: "آکواریوم", "water park": "پارک آبی",
  museum: "موزه", gallery: "گالری", "arts centre": "مرکز هنری", theatre: "تئاتر", park: "پارک", garden: "باغ",
  "nature reserve": "منطقه‌ی حفاظت‌شده", cinema: "سینما", bowling: "بولینگ", "sports centre": "مجموعه‌ی ورزشی",
  climbing: "سنگ‌نوردی", karting: "کارتینگ", viewpoint: "چشم‌انداز", attraction: "جاذبه‌ی دیدنی",
  "historic castle": "قلعه‌ی تاریخی", "historic monument": "بنای یادبود", "historic building": "بنای تاریخی", "historic palace": "کاخ تاریخی",
};
const CUISINES: Record<string, string> = {
  persian: "ایرانی", iranian: "ایرانی", italian: "ایتالیایی", pizza: "پیتزا", burger: "برگر", kebab: "کباب", "fast food": "فست‌فود",
  international: "بین‌المللی", chinese: "چینی", japanese: "ژاپنی", sushi: "سوشی", indian: "هندی", arab: "عربی", turkish: "ترکی",
  steak_house: "استیک", "steak house": "استیک", seafood: "دریایی", sandwich: "ساندویچ", chicken: "مرغ", vegetarian: "گیاهی", coffee_shop: "کافی‌شاپ", traditional: "سنتی",
};

/** OSM kinds ("café", "italian restaurant") in the reader's language; unknown kinds stay as mapped. */
export function kindLabel(kind: string, lang: Lang) {
  if (lang !== "fa") return kind;
  if (KINDS[kind]) return KINDS[kind];
  const m = kind.match(/^(.+) restaurant$/);
  if (m) return `رستوران ${CUISINES[m[1]] ?? m[1]}`;
  if (kind.startsWith("historic")) return "بنای تاریخی";
  return kind;
}
export const cuisineLabel = (c: string, lang: Lang) =>
  lang === "fa" ? c.split(";").map((x) => CUISINES[x.trim().replace(/_/g, " ")] ?? CUISINES[x.trim()] ?? x.trim()).join("، ") : c.replace(/;/g, ", ");

/** Activity events are stored as {k, v} so each reader sees them in their language. Older rows are plain text. */
export const eventJson = (k: string, v: Vars = {}) => JSON.stringify({ k, v });
export function eventText(text: string, lang: Lang) {
  if (!text.startsWith("{")) return text;
  try {
    const { k, v } = JSON.parse(text) as { k: string; v: Vars };
    const vars: Vars = {};
    for (const [key, val] of Object.entries(v ?? {})) {
      if (key.endsWith("Fa")) continue;
      const fa = v[key + "Fa"];
      vars[key] = lang === "fa" && fa ? fa : key === "msg" ? translate(lang, String(val)) : key === "name" && !val ? translate(lang, "Someone") : val;
    }
    return translate(lang, k, vars);
  } catch {
    return text;
  }
}

/** Shortlist reasons are stored as {en, fa}. */
export const reasonJson = (en: string, fa?: string) => JSON.stringify({ en, fa });
export function parseReason(raw: string): { reason: string; reasonFa?: string } {
  if (raw.startsWith("{")) {
    try {
      const r = JSON.parse(raw) as { en: string; fa?: string };
      return { reason: r.en, reasonFa: r.fa || undefined };
    } catch {}
  }
  return { reason: raw };
}
