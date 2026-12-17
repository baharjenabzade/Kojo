"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Send } from "lucide-react";
import { LangToggle, useT } from "./Lang";
import { Mark } from "./Logo";

const ease = [0.16, 1, 0.3, 1] as const;

/** Map data credit: required by the OpenStreetMap licence wherever its data is shown. */
function OsmCredit({ className = "" }: { className?: string }) {
  const t = useT();
  return (
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className={`hover:underline ${className}`}>
      {t("Map data © OpenStreetMap contributors")}
    </a>
  );
}

/** One quiet line at the end of app pages, which already have the bottom bar. */
export function SlimFooter() {
  const t = useT();
  return (
    <footer className="mx-auto mt-8 flex max-w-[1180px] flex-wrap items-center justify-between gap-2 px-6 text-[12.5px] text-ink-soft">
      <span className="flex items-center gap-1.5"><Mark size={16} /> <span>{t("kojo is Shirazi for “where?”")}</span></span>
      <OsmCredit />
    </footer>
  );
}

/** The full footer for public pages: a coral band ending on the name, said out loud. */
export function Footer() {
  const t = useT();
  const reduce = useReducedMotion();
  const [share, setShare] = useState("https://t.me/share/url");
  useEffect(() => {
    setShare(`https://t.me/share/url?url=${encodeURIComponent(location.origin)}&text=${encodeURIComponent(t("Planning an outing? Let's pick the place together on kojo."))}`);
  }, [t]);

  const cols = [
    { title: t("Get started"), links: [
      { href: "/adventures/new", label: t("Start an adventure") },
      { href: "/join", label: t("Join a group") },
      { href: "/explore", label: t("Explore the city") },
    ] },
    { title: t("Cities"), links: [
      { href: "/explore?city=tehran", label: t("Tehran") },
      { href: "/explore?city=shiraz", label: t("Shiraz") },
    ] },
    { title: t("Your kojo"), links: [
      { href: "/dashboard", label: t("Home") },
      { href: "/adventures", label: t("My adventures") },
      { href: "/saved", label: t("Saved places") },
    ] },
  ];
  // Persian letters join up, so Farsi animates the word whole instead of letter by letter.
  const word = t.lang === "fa" ? [t("kojo?")] : [...t("kojo?")];

  return (
    <footer className="relative overflow-hidden bg-forest text-white">
      {/* Soft light leaks so the coral isn't one flat sheet. */}
      <div className="pointer-events-none absolute -end-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#ffb48f]/40 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-48 -start-32 h-[26rem] w-[26rem] rounded-full bg-forest-deep/60 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto max-w-[1240px] px-5 pt-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="display text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-[1.02]">
              {t("Less debating.")}<br />{t("More exploring.")}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/adventures/new" className="btn bg-white text-forest-deep shadow-[0_10px_24px_-10px_rgb(0_0_0/0.35)] hover:bg-sage">{t("Start an adventure")}</Link>
              <a href={share} target="_blank" rel="noopener noreferrer" className="btn border border-white/40 text-white hover:bg-white/10">
                <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t("Share on Telegram")}
              </a>
            </div>
          </div>
          <nav aria-label={t("Footer")} className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {cols.map((c) => (
              <div key={c.title}>
                <h2 className="text-[12.5px] font-bold uppercase tracking-[0.1em] text-white/70">{c.title}</h2>
                <ul className="mt-3 space-y-2">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="group inline-flex items-center gap-1 text-[16px] font-semibold">
                        <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover:bg-[length:100%_2px]">{l.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100 rtl:-scale-x-100" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* The name, huge, letters landing one by one. */}
        <div className="mt-14 flex items-end justify-between gap-4 border-t border-white/25 pt-6">
          <p aria-label={t("kojo?")} className="display select-none text-[clamp(5.5rem,20vw,16rem)] font-semibold leading-[0.8] tracking-[-0.04em]">
            {word.map((ch, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className="inline-block"
                initial={reduce ? false : { y: "60%", opacity: 0, rotate: i % 2 ? 6 : -6 }}
                whileInView={{ y: 0, opacity: 1, rotate: 0 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.8, delay: i * 0.07, ease }}
              >
                {ch}
              </motion.span>
            ))}
          </p>
          <span className="mb-3 hidden max-w-[14rem] text-end text-[15px] font-semibold text-white/85 sm:block">{t("Shirazi for “where?”")}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-6 text-[13px] text-white/80">
          <span className="flex items-center gap-2"><Mark size={18} light /> © {new Date().getFullYear()} kojo</span>
          <span><OsmCredit /> · {t("Photos via Wikimedia Commons")}</span>
          <LangToggle className="text-white hover:bg-white/10" />
        </div>
      </div>
    </footer>
  );
}
