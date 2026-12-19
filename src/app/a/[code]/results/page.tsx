"use client";
import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Check, ExternalLink, Globe, Heart, LoaderCircle, Trophy, MapPin, Navigation, RefreshCw, Send, Share2, Star } from "lucide-react";
import { Logo } from "@/components/Logo";
import { MiniMap } from "@/components/MiniMap";
import { PlaceArt } from "@/components/PlaceArt";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useT } from "@/components/Lang";
import { fmtNum, kindLabel, placeName } from "@/lib/i18n";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { formatWhen, useAdventure } from "@/lib/client";
import { GroupTools } from "@/components/GroupTools";
import coaster from "../../../../../public/art/coaster.webp";
import runnersArt from "../../../../../public/art/runners.webp";

const ease = [0.16, 1, 0.3, 1] as const;

type Visit = { went: boolean; rating: number | null } | null;

/** After the outing: did you go, and how was it. Feeds Kojo's training log. */
function VisitCard({ visit, busy, send }: { visit: Visit; busy: boolean; send: (went: boolean, rating: number | null) => void }) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const answered = visit && !editing && (!visit.went || visit.rating);
  return (
    <section className="rounded-[28px] bg-sheet p-6 shadow-[var(--shadow-soft)] sm:p-8" aria-live="polite">
      <h2 className="display text-[clamp(1.5rem,3.5vw,2rem)] font-semibold leading-tight text-pine">{t("Did you go?")}</h2>
      {answered ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[16px] text-ink-soft">
          <Check className="h-4 w-4 text-forest" aria-hidden="true" />
          {t("Thanks! Kojo will remember this.")}
          <button className="text-[15px] font-semibold text-forest underline underline-offset-4" onClick={() => setEditing(true)}>{t("Change answer")}</button>
        </p>
      ) : (
        <>
          <p className="mt-2 text-[16px] text-ink-soft">{t("Tell us after your outing. It helps Kojo suggest better places.")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={`btn ${visit?.went ? "btn-primary" : "border border-line text-pine hover:bg-sage"}`} aria-pressed={!!visit?.went} disabled={busy} onClick={() => send(true, visit?.rating ?? null)}>{t("We went")}</button>
            <button className="btn border border-line text-pine hover:bg-sage" aria-pressed={visit?.went === false} disabled={busy} onClick={() => { setEditing(false); send(false, null); }}>{t("We didn't go")}</button>
          </div>
          {visit?.went && (
            <div className="mt-5">
              <p id="rate-label" className="text-[15px] font-semibold text-pine">{t("How was it?")}</p>
              <div role="radiogroup" aria-labelledby="rate-label" className="mt-2 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} role="radio" aria-checked={visit.rating === n} aria-label={t("{n} stars", { n })} disabled={busy}
                    onClick={() => { setEditing(false); send(true, n); }}
                    className="grid h-11 w-11 place-items-center rounded-xl hover:bg-sage">
                    <Star className={`h-7 w-7 ${visit.rating && n <= visit.rating ? "fill-forest text-forest" : "text-ink-soft"}`} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** A handful of drifting sparks over the campfire: the one celebratory moment in the product. */
function Sparks() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <motion.svg
          key={i}
          width="14"
          height="14"
          viewBox="0 0 10 10"
          className="absolute"
          style={{ left: `${(i * 53) % 100}%`, bottom: "-5%" }}
          initial={{ y: 0, opacity: 0, rotate: 0 }}
          animate={{ y: -(260 + ((i * 37) % 260)), opacity: [0, 1, 0], rotate: 90 }}
          transition={{ duration: 2.6 + (i % 5) * 0.35, delay: 0.5 + (i % 7) * 0.12, ease: "easeOut" }}
        >
          <path d="M5 0 6.2 3.8 10 5 6.2 6.2 5 10 3.8 6.2 0 5 3.8 3.8Z" fill={i % 3 ? "#f1c6a9" : "#d8896c"} />
        </motion.svg>
      ))}
    </div>
  );
}

export default function Results({ params }: { params: Promise<{ code: string }> }) {
  const code = use(params).code.toUpperCase();
  const t = useT();
  const { data: d, act } = useAdventure(code, 4000);
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (d && d.status !== "done" && d.winnerNote !== "awaiting-host") router.replace(d.status === "voting" || d.status === "tiebreak" ? `/a/${code}/vote` : `/a/${code}`);
  }, [d, code, router]);

  if (!d) return <div className="grid min-h-dvh place-items-center bg-pine"><LoaderCircle className="h-7 w-7 animate-spin text-sheet" aria-label={t("Loading")} /></div>;

  const run = async (action: string, payload = {}) => {
    setBusy(true);
    setErr("");
    try {
      await act(action, payload);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Host's call after a tied tie-breaker.
  if (d.winnerNote === "awaiting-host")
    return (
      <div className="min-h-dvh bg-pine px-4 py-6 text-sheet">
        <div className="mx-auto max-w-xl">
          <Logo href="/" light size={24} />
          <h1 className="display mt-10 text-[clamp(2rem,6vw,3rem)] font-semibold leading-tight">{t("Still tied!")}</h1>
          <p className="mt-2 text-sheet/80">{d.isHost ? t("You're the host, so you make the final call.") : t("Waiting for {name} to make the final call…", { name: d.host?.name || t("the host") })}</p>
          <ul className="mt-6 grid gap-3">
            {d.recs.map((r) => (
              <li key={r.place.id} className="flex items-center gap-3 rounded-[20px] bg-sheet p-2.5 text-ink">
                <PlaceArt place={r.place} className="h-20 w-20 shrink-0 rounded-[14px]" />
                <span dir="auto" className="display min-w-0 flex-1 truncate text-[20px] font-semibold text-pine">{placeName(r.place, t.lang)}</span>
                {d.isHost && <button className="btn btn-primary me-1" disabled={busy} onClick={() => run("decide", { placeId: r.place.id })}>{t("Choose")}</button>}
              </li>
            ))}
          </ul>
          {err && <p role="alert" className="mt-3 rounded-xl bg-peach p-3 text-ink">{err}</p>}
        </div>
      </div>
    );

  const res = d.results;
  const winner = res?.recs.find((r) => r.place.id === d.winner);
  const sorted = res ? [...res.recs].sort((a, b) => res.counts[b.place.id] - res.counts[a.place.id] || Number(b.place.id === d.winner) - Number(a.place.id === d.winner)) : [];
  const liked = sorted.filter((r) => res!.counts[r.place.id] > 0);
  const unliked = sorted.filter((r) => !res!.counts[r.place.id]);
  const max = Math.max(1, ...sorted.map((r) => res!.counts[r.place.id]));
  const runners = sorted.filter((r) => r.place.id !== d.winner).slice(0, 3);
  const winnerName = winner ? placeName(winner.place, t.lang) : "";
  const shareText = winner ? t("We're going to {place}! Decided together with kojo.", { place: winnerName }) : t("Our kojo adventure");
  const telegram = () => `https://t.me/share/url?url=${encodeURIComponent(location.href)}&text=${encodeURIComponent(shareText)}`;
  const share = async () => {
    const text = shareText;
    const url = location.href;
    if (typeof navigator.share === "function") return navigator.share({ title: d.name, text, url }).catch(() => {});
    await navigator.clipboard.writeText(`${text} ${url}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-dvh bg-paper">
      {/* Reveal */}
      <section className="relative overflow-hidden bg-pine text-sheet">
        <Image src={coaster} alt="" fill priority sizes="100vw" className="object-cover object-[50%_30%] opacity-90" placeholder="blur" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(20_48_86/0.15),rgb(20_48_86/0.8))] md:bg-[linear-gradient(90deg,rgb(20_48_86/0.1)_0%,rgb(20_48_86/0.35)_45%,rgb(20_48_86/0.85)_75%)] md:rtl:bg-[linear-gradient(270deg,rgb(20_48_86/0.1)_0%,rgb(20_48_86/0.35)_45%,rgb(20_48_86/0.85)_75%)]" aria-hidden="true" />
        <Sparks />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-5 sm:px-6">
          <div className="flex items-center justify-between">
            <Link href={`/a/${code}`} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/15" aria-label={t("Back to the group")}><ArrowLeft className="h-5 w-5 rtl:-scale-x-100" /></Link>
            <Logo href="/" light size={24} />
            <button onClick={share} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/15" aria-label={t("Share the result")}>{copied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}</button>
          </div>

          {winner ? (
            <div className="mt-8 grid items-center gap-8 md:grid-cols-2">
              {/* A postcard from the place: taped on, stamped "winner". */}
              <motion.div initial={{ opacity: 0, y: 30, rotate: -6 }} animate={{ opacity: 1, y: 0, rotate: -2.5 }} transition={{ duration: 0.9, ease }}
                className="relative mx-auto w-full max-w-md rounded-[22px] bg-[#fffaf0] p-3 pb-0 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)]">
                <span className="absolute -top-3.5 left-1/2 z-10 h-7 w-28 -translate-x-1/2 -rotate-3 bg-[#f5c84c]/75 shadow-[0_2px_4px_rgb(0_0_0/0.12)]" aria-hidden="true" />
                <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] ring-1 ring-black/5">
                  {winner.place.image ? (
                    <PlaceArt place={winner.place} priority className="h-full w-full" />
                  ) : (
                    <div className="h-full [&_.leaflet-control-zoom]:hidden [&_.leaflet-tile-pane]:[filter:saturate(.55)_sepia(.18)_contrast(.95)]"><MiniMap place={winner.place} /></div>
                  )}
                  <span className="pointer-events-none absolute bottom-2.5 start-2.5 z-[500] flex items-center gap-1.5 rounded-full bg-sheet/95 px-2.5 py-1 text-[12.5px] font-semibold text-pine shadow-[0_2px_8px_rgb(0_0_0/0.15)]">
                    <CategoryIcon id={winner.place.category} className="h-3.5 w-3.5 text-forest" /> {kindLabel(winner.place.kind, t.lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 px-1 py-3 text-pine">
                  <span dir="auto" className="display min-w-0 truncate text-[17px] font-semibold">{winnerName}</span>
                  <span className="shrink-0 pe-16 text-[13px] font-semibold tabular text-ink-soft">{formatWhen(d.date, d.time, t.lang)}</span>
                </div>
                <motion.span initial={{ scale: 1.6, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: 12 }} transition={{ delay: 0.75, type: "spring", stiffness: 260, damping: 14 }}
                  className="absolute -bottom-6 -end-4 z-10 grid h-[5.5rem] w-[5.5rem] place-items-center rounded-full bg-forest text-white shadow-[0_10px_24px_-8px_rgb(242_101_63/0.9)]">
                  <span className="absolute inset-1.5 rounded-full border-2 border-dashed border-white/60" aria-hidden="true" />
                  <span className="flex flex-col items-center leading-none"><Trophy className="h-6 w-6" aria-hidden="true" /><span className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em]">{t("Winner")}</span></span>
                </motion.span>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25, ease }}>
                <h1 dir="auto" className="display text-[clamp(2.6rem,7vw,4.6rem)] font-semibold leading-[0.98]">{winnerName}</h1>
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[16px] text-sheet/85">
                  <span className="inline-flex items-center gap-1.5"><Heart className="h-4 w-4 fill-peach text-peach" aria-hidden="true" /><span className="tabular font-bold text-sheet">{t("{a} of {b}", { a: res!.counts[winner.place.id], b: res!.voters })}</span> {t("liked it")}</span>
                  <span>{t("{name}'s pick", { name: d.name })}</span>
                  <span>{t(CATEGORY_BY_ID[winner.place.category].short)} · {kindLabel(winner.place.kind, t.lang)}</span>
                </p>
                {d.winnerNote && d.winnerNote !== "no-likes" && <p className="mt-2 text-[14px] text-sheet/70">{t(d.winnerNote)}</p>}
                {winner.place.address && <p className="mt-4 flex items-start gap-2 text-[15.5px]"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span dir="auto">{winner.place.address}</span></p>}
                <div className="mt-6 flex flex-wrap gap-2">
                  <a className="btn bg-sage text-pine hover:bg-sheet" href={`https://www.google.com/maps/dir/?api=1&destination=${winner.place.lat},${winner.place.lng}`} target="_blank" rel="noopener noreferrer">
                    <Navigation className="h-4 w-4" aria-hidden="true" /> {t("Directions")}
                  </a>
                  <a className="btn bg-[#2aabee] text-white hover:bg-[#229ed9]" href={telegram()} target="_blank" rel="noopener noreferrer">
                    <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t("Share on Telegram")}
                  </a>
                  {winner.place.website && (
                    <a className="btn border border-sheet/30 text-sheet hover:bg-sheet/10" href={winner.place.website} target="_blank" rel="noopener noreferrer"><Globe className="h-4 w-4" aria-hidden="true" /> {t("Website")}</a>
                  )}
                  <Link className="btn border border-sheet/30 text-sheet hover:bg-sheet/10" href={`/place/${winner.place.id}`}>{t("Place details")}</Link>
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="mx-auto mt-14 max-w-lg text-center">
              <h1 className="display text-[clamp(2.2rem,6vw,3.4rem)] font-semibold leading-tight">{t("Nobody fell for these.")}</h1>
              <p className="mt-3 text-[17px] text-sheet/80">{t("Not a single like this round.")} {d.isHost ? t("Tweak your answers and explore again.") : t("{name} can start a fresh search.", { name: d.host?.name || t("The host") })}</p>
              {d.isHost && (
                <button className="btn mt-6 bg-sage text-pine hover:bg-sheet" disabled={busy} onClick={async () => { await run("start"); router.push(`/a/${code}`); }}>
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />} {t("Explore again")}
                </button>
              )}
              {err && <p role="alert" className="mt-3 rounded-xl bg-peach p-3 text-ink">{err}</p>}
            </div>
          )}
        </div>
      </section>

      {winner && d.isMember && (
        <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
          <VisitCard visit={d.me?.visit ?? null} busy={busy} send={(went, rating) => run("visit", { went, rating })} />
          {err && <p role="alert" className="mt-3 rounded-xl bg-peach p-3 text-ink">{err}</p>}
        </div>
      )}

      {/* The group heading off together. */}
      {winner && (
        <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
          <section className="relative grid overflow-hidden rounded-[28px] bg-sheet shadow-[var(--shadow-soft)] sm:grid-cols-[1fr_minmax(0,22rem)]">
            <div className="relative z-10 p-6 sm:p-8 sm:pe-0">
              <p className="text-[12.5px] font-bold uppercase tracking-[0.08em] text-forest">{t("It's decided")}</p>
              <h2 className="display mt-1.5 text-[clamp(1.9rem,4.5vw,2.8rem)] font-semibold leading-[1.02] text-pine">{t("Round everyone up.")}</h2>
              <p className="mt-3 text-[16px] text-ink-soft">
                <span className="font-semibold text-pine">{formatWhen(d.date, d.time, t.lang)}</span> · <bdi>{winnerName}</bdi>
              </p>
            </div>
            <motion.div initial={{ opacity: 0, x: 60 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.9, ease }}
              className="relative h-56 sm:h-auto sm:min-h-60 [mask-image:linear-gradient(90deg,transparent,#000_30%)] rtl:[mask-image:linear-gradient(270deg,transparent,#000_30%)]">
              <Image src={runnersArt} alt="" fill sizes="(min-width: 640px) 22rem, 100vw" placeholder="blur" className="object-cover object-[50%_38%] rtl:-scale-x-100" />
            </motion.div>
          </section>
        </div>
      )}

      {res && (
        <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-12">
          <section aria-labelledby="dist-h" className="rounded-[28px] bg-sheet p-5 shadow-[var(--shadow-soft)] sm:p-7 md:col-span-7">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 id="dist-h" className="display text-[28px] font-semibold leading-none text-pine">{t("How the votes fell")}</h2>
              <span className="rounded-full bg-[#fbeec4] px-3 py-1 text-[13px] font-semibold text-[#7a5a12]">{res.voters === 1 ? t("Likes from {n} person.", { n: 1 }) : t("Likes from {n} people.", { n: res.voters })}</span>
            </div>
            <ol className="mt-5 space-y-2">
              {liked.map((r, i) => {
                const n = res.counts[r.place.id];
                const win = r.place.id === d.winner;
                return (
                  <motion.li key={r.place.id} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.07, ease }}
                    className={`grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-[18px] p-2.5 ${win ? "bg-forest/10 ring-1 ring-forest/30" : "bg-paper"}`}>
                    <span className={`grid h-9 w-9 place-items-center rounded-full font-display text-[16px] font-bold ${win ? "bg-forest text-white shadow-[0_6px_14px_-6px_rgb(242_101_63/0.8)]" : "bg-[#3b6fb6] text-white"}`}>
                      {win ? <Trophy className="h-4.5 w-4.5" aria-label={t("Winner")} /> : fmtNum(i + 1, t.lang)}
                    </span>
                    <span className="min-w-0">
                      <Link href={`/place/${r.place.id}`} dir="auto" className={`block truncate text-[15px] hover:underline ${win ? "font-bold text-pine" : "font-semibold text-ink"}`}>{placeName(r.place, t.lang)}</Link>
                      <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-sheet" role="img" aria-label={t("{n} likes", { n })}>
                        <motion.span className={`block h-full rounded-full ${win ? "bg-forest" : "bg-[#3b6fb6]/55"}`} initial={{ width: 0 }} whileInView={{ width: `${(n / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: 0.2 + i * 0.07, ease }} />
                      </span>
                    </span>
                    <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[14px] font-bold tabular ${win ? "bg-forest text-white" : "bg-sheet text-pine"}`}>
                      <Heart className={`h-3.5 w-3.5 ${win ? "fill-white" : "fill-forest text-forest"}`} aria-hidden="true" />{fmtNum(n, t.lang)}
                    </span>
                  </motion.li>
                );
              })}
            </ol>
            {unliked.length > 0 && (
              <div className="mt-5 border-t border-dashed border-line pt-4">
                <p className="text-[13px] font-semibold text-ink-soft">{t("No likes this time")}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {unliked.map((r) => (
                    <li key={r.place.id}><Link href={`/place/${r.place.id}`} dir="auto" className="block max-w-[14rem] truncate rounded-full bg-paper px-3 py-1.5 text-[13px] text-ink-soft transition-colors hover:bg-sand hover:text-pine">{placeName(r.place, t.lang)}</Link></li>
                  ))}
                </ul>
              </div>
            )}
            <p className="meta mt-4">{t("Individual votes stay private.")}</p>
          </section>
          {runners.length > 0 && (
            <section aria-labelledby="run-h" className="md:col-span-5">
              <h2 id="run-h" className="display text-[28px] font-semibold leading-none text-pine">{t("Runners-up")}</h2>
              <ul className="mt-5 space-y-4">
                {runners.map((r, i) => (
                  <motion.li key={r.place.id} initial={{ opacity: 0, y: 20, rotate: 0 }} whileInView={{ opacity: 1, y: 0, rotate: i % 2 ? 1.2 : -1.2 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: i * 0.1, ease }} whileHover={{ rotate: 0, y: -3 }}>
                    <Link href={`/place/${r.place.id}`} className="relative flex items-center gap-4 overflow-hidden rounded-[22px] bg-sheet p-2.5 pe-4 shadow-[var(--shadow-soft)]">
                      <PlaceArt place={r.place} className="h-20 w-20 shrink-0 rounded-[16px]" />
                      <span className="min-w-0 flex-1">
                        <span dir="auto" className="display block truncate text-[19px] font-semibold text-pine">{placeName(r.place, t.lang)}</span>
                        <span className="meta mt-0.5 flex items-center gap-1.5"><span className="capitalize">{kindLabel(r.place.kind, t.lang)}</span> · <Heart className="h-3 w-3 fill-forest text-forest" aria-hidden="true" /><span className="tabular">{Number(res.counts[r.place.id]) === 1 ? t("{n} like", { n: 1 }) : t("{n} likes", { n: Number(res.counts[r.place.id]) })}</span></span>
                      </span>
                      <span className="pointer-events-none select-none font-display text-[64px] font-bold leading-none text-[#3b6fb6]/20" aria-hidden="true">{fmtNum(i + 2, t.lang)}</span>
                      <ExternalLink className="absolute end-3 top-3 h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {/* After the decision: settle costs and keep talking. */}
      {d.isMember && (
        <div className="mx-auto grid max-w-5xl gap-5 px-4 pb-16 sm:px-6 md:grid-cols-2">
          <GroupTools d={d} act={act} />
        </div>
      )}
    </div>
  );
}
