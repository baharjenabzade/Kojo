import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Heart, LockKeyhole, MapPinned, Sparkles, Users, X } from "lucide-react";
import { Logo, Mark } from "@/components/Logo";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CATEGORIES } from "@/lib/categories";
import streetCafe from "../../public/art/street-cafe.webp";
import alleyWatercolor from "../../public/art/alley-watercolor.webp";
import friendsCircle from "../../public/art/friends-circle.webp";
import { HeroVoteDemo } from "@/components/HeroVoteDemo";
import { LangToggle } from "@/components/Lang";
import { getT } from "@/lib/lang";

const STEPS = [
  { icon: Users, title: "Gather your group", body: "Start an adventure and share a link or a six-letter code. Friends join with just a nickname." },
  { icon: Sparkles, title: "Say what you're into", body: "Seven quick questions each: interests, budget, distance, mood, needs. About a minute." },
  { icon: MapPinned, title: "Get ten real places", body: "Kojo's agent searches real map data around you and explains why each place fits your group." },
  { icon: Heart, title: "Swipe, then go", body: "Everyone votes in private. The place with the most likes wins, with directions ready." },
];

export default async function Landing() {
  const t = await getT();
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
            <p className="hero-rise mb-4 inline-flex items-center gap-2 rounded-full bg-sand/80 px-3 py-1 text-[13.5px] font-semibold text-pine">
              <span className="h-1.5 w-1.5 rounded-full bg-terracotta" aria-hidden="true" />
              {t("kojo is Shirazi for “where?”")}
            </p>
            <h1 className="hero-rise display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[0.98] text-pine" style={{ fontVariationSettings: '"SOFT" 80, "opsz" 144' }}>
              {t("Your city has more to offer.")}
            </h1>
            <p className="hero-rise [animation-delay:90ms] mt-5 max-w-[30rem] text-[18px] leading-relaxed text-ink-soft">
              {t("Discover interesting places, explore new experiences, and find somewhere everyone actually wants to go.")}
            </p>
            <div className="hero-rise [animation-delay:180ms] mt-8 flex flex-wrap gap-3">
              <Link href="/adventures/new" className="btn btn-primary h-13 px-6 text-[16px]">
                {t("Start an adventure")} <ArrowRight className="h-4.5 w-4.5 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
              <Link href="/join" className="btn btn-ghost h-13 px-6 text-[16px]">{t("Join a group")}</Link>
            </div>
            <p className="hero-rise [animation-delay:260ms] mt-6 flex items-center gap-2 text-[14px] text-ink-soft">
              <Check className="h-4 w-4 text-forest" aria-hidden="true" /> {t("No account needed. Real places from OpenStreetMap.")}
            </p>
          </div>

          <div className="relative lg:col-span-7">
            <div className="hero-plate relative overflow-hidden rounded-[32px] bg-sand shadow-[var(--shadow-float)]">
              <Image src={streetCafe} alt={t("Illustrated street café with a green awning, outdoor tables, a lamp post and dappled sunlight")} priority unoptimized className="hero-drift aspect-[16/10] h-auto w-full object-cover object-[50%_62%]" />
              <div className="hero-sun pointer-events-none absolute inset-0" aria-hidden="true" />
            </div>
            <HeroVoteDemo />
          </div>
        </section>

        <section aria-labelledby="how" className="bg-sheet py-20">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <h2 id="how" className="display max-w-xl text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.05] text-pine">
              {t("Less debating. More exploring.")}
            </h2>
            <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ icon: I, title, body }, i) => (
                <li key={title} className="relative">
                  <div className="flex items-center gap-3">
                    <span className="step-icon grid h-11 w-11 place-items-center rounded-[14px] bg-sage text-pine"><I className="h-5 w-5" aria-hidden="true" /></span>
                    {i < STEPS.length - 1 && <span className="step-line hidden h-px flex-1 border-t border-dashed border-forest/40 lg:block" aria-hidden="true" />}
                  </div>
                  <h3 className="mt-4 text-[18px] font-bold text-pine">{t(title)}</h3>
                  <p className="mt-1.5 text-[15.5px] leading-relaxed text-ink-soft">{t(body)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="cats" className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="cats" className="display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.05] text-pine">{t("What's out there")}</h2>
            <Link href="/explore" className="btn btn-ghost">{t("Open the map")} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /></Link>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {CATEGORIES.map((c, i) => (
              <li key={c.id}>
                <Link
                  href={`/explore?cats=${c.id}`}
                  className={`group relative flex h-full min-h-32 flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-4 transition-[filter] duration-200 hover:brightness-[0.97] ${i % 3 === 0 ? "bg-sage" : i % 3 === 1 ? "bg-sand" : "bg-peach/70"} ${c.id === "gems" ? "!bg-pine text-sheet" : "text-pine"}`}
                >
                  <CategoryIcon id={c.id} className="h-7 w-7 transition-transform duration-300 ease-[var(--ease-out)] group-hover:-translate-y-1 group-hover:-rotate-6" />
                  <ArrowUpRight className="absolute end-3.5 top-3.5 h-4.5 w-4.5 rtl:-scale-x-100 -translate-x-1 rtl:translate-x-1 translate-y-1 opacity-0 transition duration-200 ease-[var(--ease-out)] group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true" />
                  <span className="text-[16px] font-bold">{t(c.label)}</span>
                </Link>
              </li>
            ))}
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
            <div className="group relative mt-6 aspect-[4/3] overflow-hidden rounded-[20px] lg:aspect-auto lg:min-h-[150px] lg:flex-1">
              <Image src={friendsCircle} alt={t("Illustration of a group of friends lying in a circle, laughing together")} fill unoptimized className="object-cover object-[50%_40%] transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.04]" />
            </div>
          </div>
          <div className="panel p-7">
            <h3 className="text-[19px] font-bold text-pine">{t("Real places, honest details")}</h3>
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">{t("Every suggestion comes from OpenStreetMap. Kojo shows hours, websites and photos only when they're actually on record. It never makes them up.")}</p>
          </div>
          <div className="panel p-7">
            <h3 className="text-[19px] font-bold text-pine">{t("Needs come first")}</h3>
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-soft">{t("Dietary and accessibility needs are treated as rules, not wishes. Places that don't meet them are left out.")}</p>
          </div>
          <div className="panel p-7 lg:col-span-2">
            <h3 className="text-[19px] font-bold text-pine">{t("An agent that explains itself")}</h3>
            <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-ink-soft">{t("Every shortlisted place comes with a one-line reason tied to what your group said, so you can tell at a glance why it's there.")}</p>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
          <div className="relative overflow-hidden rounded-[32px] bg-pine">
            <Image src={alleyWatercolor} alt="" fill unoptimized className="cta-parallax object-cover object-[50%_45%] opacity-70" />
            <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_50%,rgb(38_61_53/0.55),rgb(38_61_53/0.2))]" aria-hidden="true" />
            <div className="relative px-7 py-16 text-center sm:py-24">
              <h2 className="display mx-auto max-w-2xl text-[clamp(2.2rem,5vw,3.8rem)] font-semibold leading-[1.02] text-sheet">{t("Find somewhere everyone loves.")}</h2>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/adventures/new" className="btn btn-primary h-13 px-6 text-[16px]">{t("Start an adventure")}</Link>
                <Link href="/join" className="btn h-13 border border-sheet/40 px-6 text-[16px] text-sheet hover:bg-sheet/10">{t("I have a code")}</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 pb-10 text-[13px] text-ink-soft sm:px-8">
        <span className="flex items-center gap-2"><Mark size={20} /> {t("kojo · Explore more. Decide together.")}</span>
        <span>{t("Map data © OpenStreetMap contributors · Photos via Wikimedia Commons")}</span>
      </footer>
    </div>
  );
}
