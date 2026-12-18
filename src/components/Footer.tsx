"use client";
import { useEffect, useState } from "react";
import TuckPileFooter from "./ui/tuck-pile-footer";
import { LangToggle, useT } from "./Lang";
import { Mark } from "./Logo";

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

/** The full footer for public pages: a pile of snapshots tucked behind the links. */
export function Footer() {
  const t = useT();
  const [share, setShare] = useState("https://t.me/share/url");
  useEffect(() => {
    setShare(`https://t.me/share/url?url=${encodeURIComponent(location.origin)}&text=${encodeURIComponent(t("Planning an outing? Let's pick the place together on kojo."))}`);
  }, [t]);

  return (
    <TuckPileFooter
      headline={[t("Less debating."), t("More exploring.")]}
      intro={t("kojo helps your group pick somewhere everyone actually wants to go. Start an adventure, share the code, swipe on real places nearby, and let the votes decide.")}
      photos={[
        { src: "/art/foot-subway.webp", alt: t("Someone on a train, checking the plan") },
        { src: "/art/foot-jogger.webp", alt: t("A runner and her dog out in the city") },
        { src: "/art/foot-tent.webp", alt: t("Friends in a blanket tent, picking a place") },
        { src: "/art/foot-backpack.webp", alt: t("A hiker following directions on his phone") },
      ]}
      note={[t("kojo?"), t("Shirazi for “where?”"), t("Lift me, there's"), t("a plan for you")]}
      sketch={[t("café"), t("park"), t("swipe"), t("let's go →")]}
      sticker={{ href: "/adventures/new", label: t("Start an adventure") }}
      tagline={[t("Swipe together."), t("Vote together."), t("Then just go.")]}
      labels={{ footer: t("Footer"), sketch: t("A sketch of a group plan"), home: t("kojo home") }}
      columns={[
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
          { href: share, label: t("Share on Telegram"), external: true },
        ] },
      ]}
      footnote={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} kojo · <OsmCredit /> · {t("Photos via Wikimedia Commons")}</span>
          <LangToggle className="text-white hover:bg-white/10" />
        </div>
      }
    />
  );
}
