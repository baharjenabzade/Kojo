"use client";
import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Check, ExternalLink, Globe, Heart, LoaderCircle, MapPin, Navigation, RefreshCw, Share2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { MiniMap } from "@/components/MiniMap";
import { PlaceArt } from "@/components/PlaceArt";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { useAdventure } from "@/lib/client";
import campfire from "../../../../../public/art/campfire.jpg";

const ease = [0.16, 1, 0.3, 1] as const;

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
  const { data: d, act } = useAdventure(code, 4000);
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (d && d.status !== "done" && d.winnerNote !== "awaiting-host") router.replace(d.status === "voting" || d.status === "tiebreak" ? `/a/${code}/vote` : `/a/${code}`);
  }, [d, code, router]);

  if (!d) return <div className="grid min-h-dvh place-items-center bg-pine"><LoaderCircle className="h-7 w-7 animate-spin text-sheet" aria-label="Loading" /></div>;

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
          <h1 className="display mt-10 text-[clamp(2rem,6vw,3rem)] font-semibold leading-tight">Still tied!</h1>
          <p className="mt-2 text-sheet/80">{d.isHost ? "You're the host, so you make the final call." : `Waiting for ${d.host?.name || "the host"} to make the final call…`}</p>
          <ul className="mt-6 grid gap-3">
            {d.recs.map((r) => (
              <li key={r.place.id} className="flex items-center gap-3 rounded-[20px] bg-sheet p-2.5 text-ink">
                <PlaceArt place={r.place} className="h-20 w-20 shrink-0 rounded-[14px]" />
                <span className="display min-w-0 flex-1 truncate text-[20px] font-semibold text-pine">{r.place.name}</span>
                {d.isHost && <button className="btn btn-primary mr-1" disabled={busy} onClick={() => run("decide", { placeId: r.place.id })}>Choose</button>}
              </li>
            ))}
          </ul>
          {err && <p role="alert" className="mt-3 rounded-xl bg-peach p-3 text-ink">{err}</p>}
        </div>
      </div>
    );

  const res = d.results;
  const winner = res?.recs.find((r) => r.place.id === d.winner);
  const sorted = res ? [...res.recs].sort((a, b) => res.counts[b.place.id] - res.counts[a.place.id]) : [];
  const max = Math.max(1, ...sorted.map((r) => res!.counts[r.place.id]));
  const runners = sorted.filter((r) => r.place.id !== d.winner).slice(0, 3);
  const share = async () => {
    const text = winner ? `We're going to ${winner.place.name}! Decided with kojo.` : "Our kojo adventure";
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
        <Image src={campfire} alt="" fill priority sizes="100vw" className="object-cover object-[50%_75%] opacity-80" placeholder="blur" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(38_61_53/0.15),rgb(38_61_53/0.8))] md:bg-[linear-gradient(90deg,rgb(38_61_53/0.1)_0%,rgb(38_61_53/0.35)_45%,rgb(38_61_53/0.85)_75%)]" aria-hidden="true" />
        <Sparks />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-5 sm:px-6">
          <div className="flex items-center justify-between">
            <Link href={`/a/${code}`} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-pine-2" aria-label="Back to the group"><ArrowLeft className="h-5 w-5" /></Link>
            <Logo href="/" light size={24} />
            <button onClick={share} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-pine-2" aria-label="Share the result">{copied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}</button>
          </div>

          {winner ? (
            <div className="mt-8 grid items-center gap-8 md:grid-cols-2">
              <motion.div initial={{ opacity: 0, y: 30, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -2 }} transition={{ duration: 0.9, ease }} className="rounded-[26px] bg-sheet p-2.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)]">
                {winner.place.image ? (
                  <PlaceArt place={winner.place} priority className="aspect-[4/3] rounded-[20px]" />
                ) : (
                  <div className="aspect-[4/3] overflow-hidden rounded-[20px]"><MiniMap place={winner.place} /></div>
                )}
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25, ease }}>
                <h1 className="display text-[clamp(2.6rem,7vw,4.6rem)] font-semibold leading-[0.98]" style={{ fontVariationSettings: '"SOFT" 100, "opsz" 144' }}>{winner.place.name}</h1>
                <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[16px] text-sheet/85">
                  <span className="inline-flex items-center gap-1.5"><Heart className="h-4 w-4 fill-peach text-peach" aria-hidden="true" /><span className="tabular font-bold text-sheet">{res!.counts[winner.place.id]} of {res!.voters}</span> liked it</span>
                  <span>{d.name}'s pick</span>
                  <span>{CATEGORY_BY_ID[winner.place.category].short} · {winner.place.kind}</span>
                </p>
                {d.winnerNote && d.winnerNote !== "no-likes" && <p className="mt-2 text-[14px] text-sheet/70">{d.winnerNote}</p>}
                {winner.place.address && <p className="mt-4 flex items-start gap-2 text-[15.5px]"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{winner.place.address}</p>}
                <div className="mt-6 flex flex-wrap gap-2">
                  <a className="btn bg-sage text-pine hover:bg-sheet" href={`https://www.google.com/maps/dir/?api=1&destination=${winner.place.lat},${winner.place.lng}`} target="_blank" rel="noopener noreferrer">
                    <Navigation className="h-4 w-4" aria-hidden="true" /> Directions
                  </a>
                  {winner.place.website && (
                    <a className="btn border border-sheet/30 text-sheet hover:bg-sheet/10" href={winner.place.website} target="_blank" rel="noopener noreferrer"><Globe className="h-4 w-4" aria-hidden="true" /> Website</a>
                  )}
                  <Link className="btn border border-sheet/30 text-sheet hover:bg-sheet/10" href={`/place/${winner.place.id}`}>Place details</Link>
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="mx-auto mt-14 max-w-lg text-center">
              <h1 className="display text-[clamp(2.2rem,6vw,3.4rem)] font-semibold leading-tight">Nobody fell for these.</h1>
              <p className="mt-3 text-[17px] text-sheet/80">Not a single like this round. {d.isHost ? "Tweak your answers and explore again." : `${d.host?.name || "The host"} can start a fresh search.`}</p>
              {d.isHost && (
                <button className="btn mt-6 bg-sage text-pine hover:bg-sheet" disabled={busy} onClick={async () => { await run("start"); router.push(`/a/${code}`); }}>
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />} Explore again
                </button>
              )}
              {err && <p role="alert" className="mt-3 rounded-xl bg-peach p-3 text-ink">{err}</p>}
            </div>
          )}
        </div>
      </section>

      {res && (
        <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:px-6 md:grid-cols-12">
          <section aria-labelledby="dist-h" className="md:col-span-7">
            <h2 id="dist-h" className="display text-[26px] font-semibold text-pine">How the votes fell</h2>
            <p className="meta mt-1">Likes from {res.voters} {res.voters === 1 ? "person" : "people"}. Individual votes stay private.</p>
            <ol className="mt-4 space-y-2.5">
              {sorted.map((r) => {
                const n = res.counts[r.place.id];
                const win = r.place.id === d.winner;
                return (
                  <li key={r.place.id} className="grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3">
                    <Link href={`/place/${r.place.id}`} className={`truncate text-[14.5px] hover:underline ${win ? "font-bold text-pine" : "text-ink"}`}>{r.place.name}</Link>
                    <div className="h-3 overflow-hidden rounded-full bg-sand" role="img" aria-label={`${n} likes`}>
                      <motion.div className={`h-full rounded-full ${win ? "bg-forest" : "bg-forest/35"}`} initial={{ width: 0 }} animate={{ width: `${(n / max) * 100}%` }} transition={{ duration: 0.8, delay: 0.4, ease }} />
                    </div>
                    <span className="w-6 text-right text-[14px] font-bold tabular text-pine">{n}</span>
                  </li>
                );
              })}
            </ol>
          </section>
          {runners.length > 0 && (
            <section aria-labelledby="run-h" className="md:col-span-5">
              <h2 id="run-h" className="display text-[26px] font-semibold text-pine">Runners-up</h2>
              <ul className="mt-4 space-y-3">
                {runners.map((r) => (
                  <li key={r.place.id}>
                    <Link href={`/place/${r.place.id}`} className="flex items-center gap-3 rounded-[18px] border border-line bg-sheet p-2 transition-shadow hover:shadow-[var(--shadow-soft)]">
                      <PlaceArt place={r.place} className="h-16 w-16 shrink-0 rounded-[12px]" />
                      <span className="min-w-0 flex-1">
                        <span className="display block truncate text-[18px] font-semibold text-pine">{r.place.name}</span>
                        <span className="meta"><span className="capitalize">{r.place.kind}</span> · <span className="tabular">{Number(res.counts[r.place.id])} {Number(res.counts[r.place.id]) === 1 ? "like" : "likes"}</span></span>
                      </span>
                      <ExternalLink className="mr-2 h-4 w-4 text-ink-soft" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
