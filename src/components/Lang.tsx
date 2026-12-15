"use client";
import { createContext, useContext, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { DEFAULT_LANG, LANG_COOKIE, makeT, type Lang } from "@/lib/i18n";

const Ctx = createContext<Lang>(DEFAULT_LANG);

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function useT() {
  const lang = useLang();
  return useMemo(() => Object.assign(makeT(lang), { lang }), [lang]);
}

/** Switches between Farsi and English; the server re-renders with the new direction. */
export function LangToggle({ className = "", short = false }: { className?: string; short?: boolean }) {
  const lang = useLang();
  const router = useRouter();
  const next: Lang = lang === "fa" ? "en" : "fa";
  return (
    <button
      type="button"
      lang={next}
      className={`btn btn-quiet ${className}`}
      aria-label={next === "fa" ? "فارسی" : "English"}
      onClick={() => {
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span aria-hidden="true">{short ? (next === "fa" ? "فا" : "EN") : next === "fa" ? "فارسی" : "English"}</span>
    </button>
  );
}
