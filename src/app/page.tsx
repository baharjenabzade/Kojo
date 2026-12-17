import Image from "next/image";
import Link from "next/link";
import { Accessibility, ArrowRight, ArrowUpRight, Check, Clock, Globe, Heart, ImageOff, Leaf, LockKeyhole, MapPinned, Sparkles, Users, X } from "lucide-react";
import { Logo, Mark } from "@/components/Logo";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CATEGORIES } from "@/lib/categories";
import courtyard from "../../public/art/courtyard-cafe.webp";
import friendsCircle from "../../public/art/friends-circle.webp";
import catCafe from "../../public/art/cats/cafe.webp";
import catRestaurant from "../../public/art/cats/restaurant.webp";
import catGames from "../../public/art/cats/games.webp";
import catAmusement from "../../public/art/cats/amusement.webp";
import catCulture from "../../public/art/cats/culture.webp";
import catOutdoors from "../../public/art/cats/outdoors.webp";
import catEntertainment from "../../public/art/cats/entertainment.webp";
import { HeroVoteDemo } from "@/components/HeroVoteDemo";
import { CrowdHero } from "@/components/ui/crowd-hero";
import { Footer } from "@/components/Footer";
import { ArrowCta } from "@/components/ui/arrow-cta";
import { ExpandingCards } from "@/components/ui/expanding-cards";
import { BookOpen, Castle, DoorOpen, Flower2, Landmark, ShoppingBag, Sun } from "lucide-react";
import { LangToggle } from "@/components/Lang";
import { getT } from "@/lib/lang";
import { fmtNum } from "@/lib/i18n";
import { ColorFillCard } from "@/components/ui/color-fill-card";

/** Category card art. Hidden gems has no picture on purpose. */
const CAT_ART = {
  cafe: catCafe,
  restaurant: catRestaurant,
  games: catGames,
  amusement: catAmusement,
  culture: catCulture,
  outdoors: catOutdoors,
  entertainment: catEntertainment,
} as const;

/** Bento order, size and picture focus of each card. Tall cards match the pictures' 3:4 shape; short ones show the part named. The order is also the reading order. */
const CAT_LAYOUT = [
  ["cafe", "row-span-2", "50% 50%"],
  ["games", "", "50% 72%"],
  ["restaurant", "row-span-2", "50% 50%"],
  ["culture", "", "50% 62%"],
  ["amusement", "row-span-2", "50% 50%"],
  ["entertainment", "row-span-2", "50% 50%"],
  ["outdoors", "", "50% 62%"],
  ["gems", "", "50% 50%"],
] as const;

// Light step cards flood to charcoal with white text; the dark last card floods to coral.
const LIGHT = (baseColor: string) => ({ baseColor, fillColor: "#1f2430", textColor: "#1f2430", fillTextColor: "#ffffff" });

const STEPS = [
  { icon: Users, tone: LIGHT("#ffd6c6"), title: "Gather your group", body: "Start an adventure and share a link or a six-letter code. Friends join with just a nickname." },
  { icon: Sparkles, tone: LIGHT("#e8f1fb"), title: "Say what you're into", body: "Seven quick questions each: interests, budget, distance, mood, needs. About a minute." },
  { icon: MapPinned, tone: LIGHT("#ffede6"), title: "Get ten real places", body: "Kojo's agent searches real map data around you and explains why each place fits your group." },
  { icon: Heart, tone: { baseColor: "#1f2430", fillColor: "#f2653f", textColor: "#ffffff", fillTextColor: "#ffffff" }, title: "Swipe, then go", body: "Everyone votes in private. The place with the most likes wins, with directions ready." },
];

// Famous places in Shiraz. Photos: Wikimedia Commons (CC BY / CC BY-SA); the licence needs the credit, shown on each open card.
// shortcut: photos are hotlinked from upload.wikimedia.org; copy them into public/ to stop depending on it.
const SHIRAZ = [
  { id: "eram", title: "Eram Garden", description: "A historic Persian garden of cypress paths and a Qajar-era mansion, part of the UNESCO-listed Persian Garden.", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/Eramgarden98.jpg/1280px-Eramgarden98.jpg", icon: Flower2, credit: "Ebrahim Rahiminezhad, CC BY-SA 4.0" },
  { id: "nasir", title: "Nasir al-Mulk Mosque", description: "The Pink Mosque. Morning sun through its stained glass fills the prayer hall with colour.", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/2018-09-22_Iran%2C_Shiraz%2C_Nasir_al-Mulk_Mosque_%28winter_prayer_hall%29_%283%29.jpg/1280px-2018-09-22_Iran%2C_Shiraz%2C_Nasir_al-Mulk_Mosque_%28winter_prayer_hall%29_%283%29.jpg", icon: Sun, credit: "Laurens R. Krol, CC BY 4.0" },
  { id: "hafez", title: "Tomb of Hafez", description: "The garden tomb of the 14th-century poet Hafez, where people come to read his poems.", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1f/Mausoleo_de_Hafez%2C_Shiraz%2C_Ir%C3%A1n%2C_2016-09-24%2C_DD_12-14_HDR.jpg/1280px-Mausoleo_de_Hafez%2C_Shiraz%2C_Ir%C3%A1n%2C_2016-09-24%2C_DD_12-14_HDR.jpg", icon: BookOpen, credit: "Diego Delso, CC BY-SA 4.0" },
  { id: "vakil", title: "Vakil Bazaar", description: "A vaulted brick bazaar built in the 18th century under Karim Khan Zand.", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Bazaar_de_Vakil%2C_Shiraz%2C_Ir%C3%A1n%2C_2016-09-24%2C_DD_48.jpg/1280px-Bazaar_de_Vakil%2C_Shiraz%2C_Ir%C3%A1n%2C_2016-09-24%2C_DD_48.jpg", icon: ShoppingBag, credit: "Diego Delso, CC BY-SA 4.0" },
  { id: "arg", title: "Arg of Karim Khan", description: "An 18th-century Zand citadel in the heart of the city. One of its corner towers leans.", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Arg_of_Karim_Khan%2C_Shiraz_01.jpg/1280px-Arg_of_Karim_Khan%2C_Shiraz_01.jpg", icon: Castle, credit: "Bernard Gagnon, CC BY-SA 4.0" },
  { id: "quran", title: "Quran Gate", description: "The historic northern gateway into Shiraz, on the road to Isfahan.", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Shiraz_Quran_Gate_at_night.jpg/1280px-Shiraz_Quran_Gate_at_night.jpg", icon: DoorOpen, credit: "Bernd81, CC BY-SA 4.0" },
  { id: "persepolis", title: "Persepolis", description: "The Achaemenid ceremonial capital, about an hour's drive from Shiraz. A UNESCO World Heritage site.", img: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Persepolis%2C_Iran_15.jpg/1280px-Persepolis%2C_Iran_15.jpg", icon: Landmark, credit: "Bernard Gagnon, CC BY-SA 4.0" },
];

export default async function Landing() {
  const t = await getT();
  // The headline marks its coloured words with *…*, so each language chooses which words they are.
  const [heroLead, heroEm, heroTail] = t("Your city has *more* to offer.").split("*");
  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-5 pt-5 sm:px-8">
        <Logo />
        <nav aria-label={t("Site")} className="flex items-center gap-1 sm:gap-2">
          <LangToggle className="px-2.5" />
          <Link href="/explore" className="btn btn-quiet hidden md:inline-flex">{t("Explore the city")}</Link>
          <Link href="/join" className="btn btn-quiet hidden sm:inline-flex">{t("Join a group")}</Link>
          <Link href="/dashboard" className="btn btn-pine">{t("Open kojo")}</Link>
        </nav>
      </header>

      <main>
        {/* First viewport: the promise on the left, the world on the right, the vote floating between them. */}
        <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:pt-14">
          <div className="lg:col-span-5">
            <h1 className="hero-rise display text-[clamp(2.8rem,6.4vw,5.25rem)] font-bold leading-[0.96] text-pine [text-wrap:balance]">
              {heroLead}
              <span className="relative inline-block text-forest">
                {heroEm}
                {/* The same hand-drawn underline as the how-it-works heading, drawn once on load. */}
                <svg className="hero-squiggle absolute -bottom-1 start-0 h-[0.16em] w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 8c30-6 52 3 80-1s50-6 78-1 52 4 80-1 34-3 56 0" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" pathLength={1} />
                </svg>
              </span>
              {heroTail}
            </h1>
            <p className="hero-rise [animation-delay:90ms] mt-5 max-w-[30rem] text-[18px] leading-relaxed text-ink-soft">
              {t("Discover interesting places, explore new experiences, and find somewhere everyone actually wants to go.")}
            </p>
            <div className="hero-rise [animation-delay:180ms] mt-8 flex flex-wrap gap-3">
              {/* A dashed arrow follows the mouse and points at this button. */}
              <ArrowCta href="/adventures/new" className="btn btn-primary h-13 px-6 text-[16px]">
                {t("Start an adventure")} <ArrowRight className="h-4.5 w-4.5 rtl:-scale-x-100" aria-hidden="true" />
              </ArrowCta>
              <Link href="/join" className="btn btn-ghost h-13 px-6 text-[16px]">{t("Join a group")}</Link>
            </div>
            <p className="hero-rise [animation-delay:260ms] mt-6 flex items-center gap-2 text-[14px] text-ink-soft">
              <Check className="h-4 w-4 text-forest" aria-hidden="true" /> {t("No account needed. Real places from OpenStreetMap.")}
            </p>
          </div>

          <div className="relative lg:col-span-7">
            <div className="hero-plate relative overflow-hidden rounded-[32px] bg-sand shadow-[var(--shadow-float)]">
              <Image src={courtyard} alt={t("Illustrated café courtyard with orange walls, a tall tree and orange chairs around small tables")} priority unoptimized placeholder="blur" className="hero-drift aspect-[16/10] h-auto w-full object-cover object-[50%_72%]" />
              <div className="hero-sun pointer-events-none absolute inset-0" aria-hidden="true" />
            </div>
            {/* The name, said out loud: a speech bubble asking "kojo?", the way Shirazis ask "where?". Sides are physical to stay clear of the vote demo: top-right on phones, top-left from sm up. */}
            <p className="hero-pop absolute -right-1 -top-9 z-10 rotate-[4deg] sm:-left-6 sm:-top-10 sm:right-auto sm:-rotate-[5deg]">
              <span className="relative block rounded-[22px] bg-sheet px-5 pb-3 pt-2.5 shadow-[var(--shadow-float)]">
                <span className="display block text-[38px] leading-none text-forest sm:text-[46px]">{t("kojo?")}</span>
                <span className="mt-1 block text-[13px] font-semibold text-ink-soft">{t("Shirazi for “where?”")}</span>
                <svg className="absolute -bottom-[13px] right-9 h-4 w-6 -scale-x-100 text-sheet sm:left-9 sm:right-auto sm:scale-x-100" viewBox="0 0 24 16" aria-hidden="true">
                  <path d="M0 0h24L6 16Z" fill="currentColor" />
                </svg>
              </span>
            </p>
            <HeroVoteDemo />
          </div>
        </section>

        <section aria-labelledby="how" className="relative overflow-hidden bg-sheet py-20 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <h2 id="how" className="display max-w-xl text-[clamp(2.2rem,4.6vw,3.6rem)] font-bold leading-[1.02] text-pine">
              {t("Less debating.")}{" "}
              <span className="relative inline-block whitespace-nowrap text-forest">
                {t("More exploring.")}
                {/* Hand-drawn underline that draws itself in as the heading scrolls into view. */}
                <svg className="how-squiggle absolute -bottom-2 start-0 h-3 w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 8c30-6 52 3 80-1s50-6 78-1 52 4 80-1 34-3 56 0" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" pathLength={1} />
                </svg>
              </span>
            </h2>
            {/* Steps as tilted, coloured cards, like notes pinned on a board. They straighten and lift on hover. */}
            <div className="relative mt-14">
            {/* A dashed route that winds behind the cards from step one to the outing, like a path on a map. Flipped for right-to-left. */}
            <svg className="how-route pointer-events-none absolute -inset-x-6 -top-10 hidden h-auto w-[calc(100%+3rem)] text-forest lg:block rtl:-scale-x-100" viewBox="0 0 1300 400" fill="none" aria-hidden="true">
              <defs>
                {/* Rounded arrowhead that follows the line's direction at its end. */}
                <marker id="how-arrow" viewBox="0 0 12 12" refX="6" refY="6" markerWidth="5" markerHeight="5" orient="auto" markerUnits="strokeWidth">
                  <path d="M2 1.5 10.5 6 2 10.5 4 6Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                </marker>
              </defs>
              {/* Start pin */}
              <circle cx="40" cy="18" r="9" fill="var(--color-sheet)" stroke="currentColor" strokeWidth="3.5" />
              <circle cx="40" cy="18" r="3.5" fill="currentColor" />
              <path className="how-route-line" d="M40 30C16 112 44 172 330 160c130-6 40-92 330-60 160 18 220 150 320 115 100-33 170 85 250 150" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.5 14" markerEnd="url(#how-arrow)" />
            </svg>
            <ol className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {STEPS.map(({ icon: I, title, body, tone }, i) => (
                <li
                  key={title}
                  className={`how-card group relative transition-[rotate] duration-500 ease-[var(--ease-out)] hover:rotate-0 ${i % 2 ? "sm:rotate-[1.6deg] lg:mt-8" : "sm:-rotate-[1.4deg]"}`}
                  style={{ "--i": i } as React.CSSProperties}
                >
                  {/* On hover the card floods with a deeper colour from where the pointer came in. Not a control, so no tab stop. */}
                  <ColorFillCard
                    {...tone}
                    origin="mouse"
                    duration={1400}
                    lift={-6}
                    tabIndex={-1}
                    role={undefined}
                    borderColor="transparent"
                    className="h-full cursor-default"
                    style={{ borderRadius: 26, borderWidth: 0, padding: "1.5rem 1.5rem 1.75rem", boxShadow: "var(--shadow-soft)" }}
                  >
                    <span className="display pointer-events-none absolute -end-2 -top-6 -z-10 text-[120px] leading-none opacity-[0.13] transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-1 group-hover:scale-105" aria-hidden="true">
                      {fmtNum(i + 1, t.lang)}
                    </span>
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-sheet shadow-sm transition-transform duration-500 ease-[var(--ease-out)] group-hover:-rotate-12">
                      <I className="h-5 w-5 text-forest" aria-hidden="true" />
                    </span>
                    <h3 className="display mt-6 text-[22px] leading-tight">{t(title)}</h3>
                    <p className="mt-2 text-[15.5px] leading-relaxed opacity-80">{t(body)}</p>
                  </ColorFillCard>
                </li>
              ))}
            </ol>
            </div>
          </div>
        </section>

        <section aria-labelledby="shiraz" className="mx-auto max-w-[1240px] px-5 pt-20 sm:px-8">
          <h2 id="shiraz" className="display text-[clamp(2rem,4vw,3rem)] font-bold leading-tight text-pine">{t("Famous places in Shiraz")}</h2>
          <p className="mt-2 text-[16px] text-ink-soft">{t("Hover or tap a card to see more.")}</p>
          <ExpandingCards
            className="mt-8"
            items={SHIRAZ.map(({ id, title, description, img, icon: I, credit }) => ({ id, title: t(title), description: t(description), imgSrc: img, icon: <I className="h-5 w-5" />, credit: `${t("Photo")}: ${credit}, Wikimedia Commons` }))}
          />
        </section>

        <section aria-labelledby="cats" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="cats" className="display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.05] text-pine">{t("What's out there")}</h2>
            <Link href="/explore" className="btn btn-ghost">{t("Open the map")} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /></Link>
          </div>
          <ul className="cat-grid mt-10 grid grid-flow-dense grid-cols-2 gap-3 sm:grid-cols-4">
            {CAT_LAYOUT.map(([id, size, pos], i) => {
              const c = CATEGORIES.find((x) => x.id === id)!;
              const art = id === "gems" ? null : CAT_ART[id];
              return (
                <li key={c.id} className={`cat-rise ${size}`} style={{ "--i": i } as React.CSSProperties}>
                  <Link
                    href={`/explore?cats=${c.id}`}
                    className="cat-float group relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-4 text-white shadow-[var(--shadow-soft)] transition-shadow duration-300 hover:shadow-[var(--shadow-float)]"
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    {art ? (
                      <>
                        <Image src={art} alt="" fill placeholder="blur" sizes="(min-width: 640px) 25vw, 50vw" className="-z-10 object-cover transition-[filter] duration-300 group-hover:brightness-105" style={{ objectPosition: pos }} />
                        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(20_24_34/0.05)_25%,rgb(20_24_34/0.7)_100%)] transition-opacity duration-300 group-hover:opacity-90" aria-hidden="true" />
                      </>
                    ) : (
                      // Hidden gems: plain charcoal with a slow coral glow instead of a picture.
                      <div className="gem-glow absolute inset-0 -z-10 bg-pine" aria-hidden="true" />
                    )}
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-white/90 text-pine shadow-sm backdrop-blur transition-transform duration-300 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:-rotate-6">
                      <CategoryIcon id={c.id} className="h-5 w-5" />
                    </span>
                    <ArrowUpRight className="absolute end-3.5 top-3.5 h-4.5 w-4.5 rtl:-scale-x-100 -translate-x-1 rtl:translate-x-1 translate-y-1 opacity-0 transition duration-200 ease-[var(--ease-out)] group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
                    <span className="text-[16px] font-bold [text-shadow:0_1px_8px_rgb(20_24_34/0.45)]">{t(c.label)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="why" className="mx-auto grid max-w-[1240px] gap-4 px-5 pb-20 sm:px-8 lg:grid-cols-3">
          <h2 id="why" className="sr-only">{t("Why groups use kojo")}</h2>
          <div className="flex flex-col rounded-[var(--radius-panel)] bg-pine p-7 text-sheet lg:row-span-2">
            <LockKeyhole className="h-7 w-7 text-peach" aria-hidden="true" />
            <h3 className="display mt-6 text-[30px] font-semibold leading-tight">{t("Votes stay private. The result doesn't.")}</h3>
            <p className="mt-3 text-[16px] leading-relaxed text-sheet/80">
              {t("Nobody sees anyone's swipes. Kojo only shows who has finished, then reveals the winner and how the votes fell. If it's a tie, there's a quick tie-breaker round.")}
            </p>
            {/* Four friends finishing one by one, on a loop: progress is visible, the votes are not. */}
            <div className="mt-5 flex items-center gap-3">
              <span className="flex -space-x-2 rtl:space-x-reverse">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="why-dot grid h-9 w-9 place-items-center rounded-full border-2 border-pine bg-pine-2 text-pine" style={{ "--i": i } as React.CSSProperties}>
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                ))}
              </span>
              <span className="text-[14px] text-sheet/80">{t("Who's finished")}</span>
            </div>
            <div className="group relative mt-6 aspect-square overflow-hidden rounded-[20px]">
              <Image src={friendsCircle} alt={t("Illustration of a group of friends lying in a circle, laughing together")} fill placeholder="blur" sizes="(min-width: 1024px) 30vw, 100vw" className="object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.04]" />
            </div>
          </div>
          {/* Each claim gets a small looping example of itself. The examples are generic and labelled, never real place data. */}
          <div className="panel why-card flex flex-col p-7">
            <h3 className="text-[19px] font-bold text-pine">{t("Real places, honest details")}</h3>
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">{t("Every suggestion comes from OpenStreetMap. Kojo shows hours, websites and photos only when they're actually on record. It never makes them up.")}</p>
            <div className="mt-auto pt-6">
              <p className="meta mb-2">{t("Example")}</p>
              <ul className="space-y-2 text-[14.5px]">
                {([[Clock, "Opening hours", true], [Globe, "Website", true], [ImageOff, "Photo", false]] as const).map(([I, label, on], i) => (
                  <li key={label} className={`why-row flex items-center gap-3 rounded-[14px] px-3 py-2.5 ${on ? "bg-sand" : "border border-dashed border-line text-ink-soft"}`} style={{ "--i": i } as React.CSSProperties}>
                    <I className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-semibold">{t(label)}</span>
                    <span className={`ms-auto flex items-center gap-1 text-[13px] ${on ? "font-semibold text-go" : ""}`}>
                      {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      {t(on ? "On record" : "Not on record, left blank")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="panel why-card flex flex-col p-7">
            <h3 className="text-[19px] font-bold text-pine">{t("Needs come first")}</h3>
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">{t("Dietary and accessibility needs are treated as rules, not wishes. Places that don't meet them are left out.")}</p>
            <div className="mt-auto pt-6">
              <p className="meta mb-2">{t("Example")}</p>
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="chip !bg-peach/60 !text-pine"><Leaf className="h-3.5 w-3.5" aria-hidden="true" />{t("Vegetarian")}</span>
                <span className="chip !bg-peach/60 !text-pine"><Accessibility className="h-3.5 w-3.5" aria-hidden="true" />{t("Step-free entrance")}</span>
              </div>
              <ul className="space-y-2 text-[14.5px]">
                {([["Garden café", null], ["Rooftop grill", "No step-free entrance"], ["Book café", null]] as const).map(([name, out], i) => (
                  <li key={name} className={`why-row relative flex items-center gap-3 rounded-[14px] bg-sand px-3 py-2.5 ${out ? "why-out" : ""}`} style={{ "--i": i } as React.CSSProperties}>
                    {out ? <X className="h-4 w-4 shrink-0 text-terracotta-deep" aria-hidden="true" /> : <Check className="h-4 w-4 shrink-0 text-go" aria-hidden="true" />}
                    <span className={`font-semibold ${out ? "why-strike relative" : ""}`}>{t(name)}</span>
                    {out && <span className="ms-auto text-[13px] text-terracotta-deep">{t(out)}</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="panel why-card flex flex-col p-7 lg:col-span-2">
            <h3 className="text-[19px] font-bold text-pine">{t("An agent that explains itself")}</h3>
            <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-ink-soft">{t("Every shortlisted place comes with a one-line reason tied to what your group said, so you can tell at a glance why it's there.")}</p>
            <div className="mt-auto pt-6">
              <p className="meta mb-2">{t("Example")}</p>
              <div className="grid items-center gap-3 sm:grid-cols-[auto_auto_1fr]">
                <p className="w-fit rounded-[18px] rounded-es-[6px] bg-sky px-4 py-2.5 text-[15px] text-pine">
                  <span className="meta block">{t("From your group")}</span>
                  {t("“Somewhere calm, not too far”")}
                </p>
                <ArrowRight className="hidden h-5 w-5 text-forest sm:block rtl:-scale-x-100" aria-hidden="true" />
                <p className="rounded-[18px] border border-line bg-sheet px-4 py-2.5 text-[15px] text-pine shadow-[var(--shadow-soft)]">
                  <span className="meta flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-forest" aria-hidden="true" />{t("Kojo's reason")}</span>
                  {/* The reason writes itself out, pauses, then starts again. */}
                  <span className="why-type block font-semibold">{t("Quiet courtyard, a 10-minute walk away. Matches “somewhere calm”.")}</span>
                </p>
              </div>
            </div>
          </div>
        </section>
        {/* Closing scene: a crowd walks by while group invites fly out and replies come back. */}
        <CrowdHero className="border-t border-line" />
      </main>
      <Footer />

      <footer className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 pb-10 text-[13px] text-ink-soft sm:px-8">
        <span className="flex items-center gap-2"><Mark size={20} /> {t("kojo · Explore more. Decide together.")}</span>
        <span>{t("Map data © OpenStreetMap contributors · Photos via Wikimedia Commons")}</span>
      </footer>
    </div>
  );
}
