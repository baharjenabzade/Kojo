"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react";
import { ArrowLeft, Check, ChevronDown, Clock, ExternalLink, Heart, LoaderCircle, MapPin, Sparkles, Undo2, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PlaceArt } from "@/components/PlaceArt";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useT } from "@/components/Lang";
import { cuisineLabel, dirOf, fmtKm, kindLabel, placeName } from "@/lib/i18n";
import { CATEGORY_BY_ID } from "@/lib/categories";
import { useAdventure } from "@/lib/client";
import type { Rec } from "@/lib/types";

const SPRING = { type: "spring", stiffness: 380, damping: 32 } as const;
const THRESHOLD = 110;

function Needle({ x }: { x: ReturnType<typeof useMotionValue<number>> }) {
  const rotate = useTransform(x, [-180, 180], [-80, 80]);
  return (
    <div className="relative grid h-22 w-22 place-items-center rounded-full border-2 border-sheet/70" aria-hidden="true">
      {[0, 180].map((a) => <span key={a} className="absolute h-2 w-0.5 rounded bg-sheet/60" style={{ transform: `rotate(${a}deg) translateY(-36px)` }} />)}
      <X className="absolute left-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-terracotta" strokeWidth={3} />
      <Heart className="absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 fill-sage text-sage" />
      <motion.svg width="60" height="60" viewBox="0 0 44 44" style={{ rotate }}>
        <path d="M22 6 25.5 22 22 24.5 18.5 22Z" fill="#d8896c" />
        <path d="M22 38 25.5 22 22 19.5 18.5 22Z" fill="#f7f1e5" fillOpacity="0.6" />
        <circle cx="22" cy="22" r="2.4" fill="#263d35" stroke="#f7f1e5" strokeWidth="1.2" />
      </motion.svg>
    </div>
  );
}

function Card({ rec, top, open, setOpen, step }: { rec: Rec; top: boolean; open: boolean; setOpen: (o: boolean) => void; step: [number, number] }) {
  const t = useT();
  const reduce = useReducedMotion();
  const [tilt, setTilt] = useState<React.CSSProperties>({});
  const p = rec.place;
  const name = placeName(p, t.lang);
  const kind = kindLabel(p.kind, t.lang);
  // Photo card that leans toward the mouse; skipped while dragging, on touch, and for reduced motion.
  const move = (e: React.PointerEvent<HTMLElement>) => {
    if (!top || reduce || e.pointerType !== "mouse" || e.buttons) return setTilt({});
    const r = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -12, ry = ((e.clientX - r.left) / r.width - 0.5) * 12;
    setTilt({ transform: `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.02,1.02,1.02)`, transition: "transform .1s ease-out" });
  };
  const dots = Math.min(step[1], 8), at = Math.min(step[0], dots - 1);
  // The deck is laid out left-to-right (swipe right = like); card text follows the reader's language.
  return (
    <article
      dir={dirOf(t.lang)}
      onPointerMove={move}
      onPointerLeave={() => setTilt({ transform: "perspective(1000px) rotateX(0) rotateY(0)", transition: "transform .4s ease-in-out" })}
      style={tilt}
      className="relative h-full overflow-hidden rounded-[28px] bg-pine shadow-[0_30px_60px_-30px_rgb(0_0_0/0.55)] [transform-style:preserve-3d]"
      aria-label={top ? `${name}, ${kind}` : undefined}
      aria-hidden={!top}
    >
      <div className="absolute inset-0 scale-110"><PlaceArt place={p} className="h-full w-full" priority={top} /></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" aria-hidden="true" />

      <div className="absolute inset-0 flex flex-col p-4 text-white sm:p-5">
        {/* Glass header: name and what kind of place */}
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-black/35 p-4 backdrop-blur-md">
          <div className="min-w-0">
            <h2 dir="auto" className="display text-[clamp(1.35rem,4vw,1.7rem)] font-semibold leading-tight">{name}</h2>
            <p className="mt-0.5 text-[12.5px] capitalize text-white/75">{t(CATEGORY_BY_ID[p.category].short)} · {kind}</p>
          </div>
          <CategoryIcon id={p.category} className="h-5 w-5 shrink-0 text-white/90" />
        </div>
        <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-black/40 px-3.5 py-1.5 text-[13px] font-semibold backdrop-blur-sm">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" /><span className="tabular">{fmtKm(rec.distanceKm, t.lang)}</span>
        </span>

        <div className="mt-auto">
          <p className="flex gap-2 text-[14.5px] leading-snug text-white/95">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-peach" aria-hidden="true" /> {(t.lang === "fa" && rec.reasonFa) || rec.reason}
          </p>
          {top && (
            <button type="button" className="mt-1 inline-flex min-h-10 items-center gap-1 text-[14px] font-semibold text-white" aria-expanded={open} onClick={() => setOpen(!open)} onPointerDownCapture={(e) => e.stopPropagation()}>
              {open ? t("Hide details") : t("Details")} <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
          )}
          {top && open && (
            <div className="mb-2 space-y-1.5 rounded-2xl border border-white/15 bg-black/45 p-3 text-[14px] backdrop-blur-md" onPointerDownCapture={(e) => e.stopPropagation()}>
              {p.address && <p dir="auto" className="flex items-start gap-1.5"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />{p.address}</p>}
              {p.description && <p dir="auto">{p.description}</p>}
              {p.cuisine && <p className="capitalize">{t("Cuisine: {c}", { c: cuisineLabel(p.cuisine, t.lang) })}</p>}
              <p className="flex items-start gap-1.5"><Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span dir="ltr">{p.openingHours ?? t("Hours not listed")}</span></p>
              <Link href={`/place/${p.id}`} target="_blank" className="inline-flex items-center gap-1 font-semibold underline">{t("Full place page")} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></Link>
            </div>
          )}
          {/* Where you are in the deck */}
          <div className="flex justify-center gap-2 pt-1" aria-hidden="true">
            {Array.from({ length: dots }, (_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === at ? "w-4 bg-white" : "w-1.5 bg-white/35"}`} />)}
          </div>
        </div>
      </div>
    </article>
  );
}

function Deck({ recs, index, onVote, onUndo, busy }: { recs: Rec[]; index: number; onVote: (id: string, v: 1 | -1) => Promise<void>; onUndo: () => void; busy: boolean }) {
  const t = useT();
  const x = useMotionValue(0);
  const reduce = useReducedMotion();
  const rotate = useTransform(x, [-240, 240], [-10, 10]);
  const likeO = useTransform(x, [30, THRESHOLD], [0, 1]);
  const passO = useTransform(x, [-THRESHOLD, -30], [1, 0]);
  const [open, setOpen] = useState(false);
  const rec = recs[index];

  const commit = useCallback(
    async (v: 1 | -1) => {
      if (!rec || busy) return;
      setOpen(false);
      if (!reduce) await animate(x, v * (window.innerWidth * 0.9), { duration: 0.28, ease: [0.4, 0, 1, 1] });
      await onVote(rec.place.id, v);
      x.set(0);
    },
    [rec, busy, reduce, x, onVote],
  );

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea")) return;
      if (e.key === "ArrowRight") commit(1);
      else if (e.key === "ArrowLeft") commit(-1);
      else if (e.key === "Backspace" || e.key.toLowerCase() === "u") onUndo();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [commit, onUndo]);

  const end = (_: unknown, info: PanInfo) => {
    const v = info.offset.x + info.velocity.x * 0.15;
    if (Math.abs(v) > THRESHOLD) commit(v > 0 ? 1 : -1);
    else animate(x, 0, SPRING);
  };

  return (
    <div dir="ltr" className="flex min-h-0 flex-1 flex-col">
      <div className="relative mx-auto min-h-0 w-full max-w-[440px] flex-1">
        {recs[index + 1] && (
          <div className="absolute inset-0 translate-y-3 scale-[0.95] opacity-70">
            <Card rec={recs[index + 1]} top={false} open={false} setOpen={() => {}} step={[index + 1, recs.length]} />
          </div>
        )}
        {rec && (
          <motion.div
            key={rec.place.id}
            className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
            style={{ x, rotate }}
            drag="x"
            dragSnapToOrigin={false}
            dragElastic={0.9}
            dragMomentum={false}
            onDragEnd={end}
            initial={reduce ? false : { scale: 0.96, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING}
          >
            <Card rec={rec} top open={open} setOpen={setOpen} step={[index, recs.length]} />
            <motion.span style={{ opacity: likeO }} className="pointer-events-none absolute left-5 top-14 rotate-[-10deg] rounded-xl border-[3px] border-forest bg-sheet/90 px-3 py-1 display text-[26px] font-semibold italic text-forest">{t("Like")}</motion.span>
            <motion.span style={{ opacity: passO }} className="pointer-events-none absolute right-5 top-14 rotate-[10deg] rounded-xl border-[3px] border-terracotta-deep bg-sheet/90 px-3 py-1 display text-[26px] font-semibold italic text-terracotta-deep">{t("Pass")}</motion.span>
          </motion.div>
        )}
      </div>

      <div className="mx-auto mt-5 flex w-full max-w-[440px] items-center justify-between">
        <button className="grid h-16 w-16 place-items-center rounded-full border-2 border-terracotta bg-transparent text-terracotta transition-transform active:scale-95 disabled:opacity-50" onClick={() => commit(-1)} disabled={busy} aria-label={t("Pass (left arrow)")}>
          <X className="h-7 w-7" strokeWidth={2.4} />
        </button>
        <div className="flex flex-col items-center gap-1.5">
          <Needle x={x} />
          <button className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-[13.5px] font-semibold text-sheet/85 hover:text-sheet disabled:opacity-40" onClick={onUndo} disabled={index === 0 || busy} aria-label={t("Undo last vote (U)")}>
            <Undo2 className="h-4 w-4" aria-hidden="true" /> {t("Undo")}
          </button>
        </div>
        <button className="grid h-16 w-16 place-items-center rounded-full bg-sage text-pine shadow-[var(--shadow-float)] transition-transform active:scale-95 disabled:opacity-50" onClick={() => commit(1)} disabled={busy} aria-label={t("Like (right arrow)")}>
          <Heart className="h-7 w-7" strokeWidth={2.4} />
        </button>
      </div>
      <p dir={dirOf(t.lang)} className="mt-3 hidden text-center text-[12.5px] text-sheet/60 sm:block">{t("Drag the card, or use ← and → keys. U to undo.")}</p>
    </div>
  );
}

function TieBreak({ recs, onPick, busy }: { recs: Rec[]; onPick: (id: string) => void; busy: boolean }) {
  const t = useT();
  const [pick, setPick] = useState<string | null>(null);
  return (
    <div className="mx-auto w-full max-w-xl">
      <h1 className="display text-[clamp(1.8rem,5vw,2.6rem)] font-semibold leading-tight text-sheet">{t("It's a tie! Pick your favourite.")}</h1>
      <p className="mt-1 text-sheet/75">{t("One choice each. Still private.")}</p>
      <div className="mt-5 grid gap-3" role="radiogroup" aria-label={t("Tied places")}>
        {recs.map((r) => (
          <button key={r.place.id} role="radio" aria-checked={pick === r.place.id} onClick={() => setPick(r.place.id)} className={`flex items-center gap-3 rounded-[20px] p-2.5 text-start transition-colors ${pick === r.place.id ? "bg-peach" : "bg-sheet"}`}>
            <PlaceArt place={r.place} className="h-20 w-20 shrink-0 rounded-[14px]" />
            <span className="min-w-0">
              <span dir="auto" className="display block truncate text-[20px] font-semibold text-pine">{placeName(r.place, t.lang)}</span>
              <span className="meta"><span className="capitalize">{kindLabel(r.place.kind, t.lang)}</span> · <span className="tabular">{fmtKm(r.distanceKm, t.lang)}</span></span>
            </span>
            {pick === r.place.id && <Check className="ms-auto me-2 h-6 w-6 shrink-0 text-pine" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <button className="btn mt-5 h-13 w-full bg-sage text-[16px] text-pine hover:bg-sheet disabled:bg-pine-2 disabled:text-sheet/60 disabled:opacity-100" disabled={!pick || busy} onClick={() => pick && onPick(pick)}>
        {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />} {t("Lock in my pick")}
      </button>
    </div>
  );
}

export default function VotePage({ params }: { params: Promise<{ code: string }> }) {
  const code = use(params).code.toUpperCase();
  const t = useT();
  const { data: d, act } = useAdventure(code, 3000);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!d) return;
    if (!d.isMember) router.replace(`/a/${code}`);
    else if (d.status === "done") router.replace(`/a/${code}/results`);
    else if (d.status === "lobby" || d.status === "generating") router.replace(`/a/${code}`);
  }, [d, code, router]);

  const vote = useCallback(
    async (placeId: string, value: 1 | -1) => {
      setBusy(true);
      setErr("");
      try {
        await act("vote", { placeId, value });
      } catch (e) {
        setErr((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [act],
  );
  const undo = useCallback(async () => {
    setBusy(true);
    try {
      await act("undo");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [act]);

  const recs = d?.recs ?? [];
  const votedIds = new Set(d?.me?.votes.map((v) => v.placeId));
  const index = recs.findIndex((r) => !votedIds.has(r.place.id));
  const finished = d && (d.round === 2 ? (d.me?.votes.length ?? 0) > 0 : index === -1 && recs.length > 0);
  const doneCount = d?.members.filter((m) => m.votesDone).length ?? 0;

  return (
    <div className="flex min-h-dvh flex-col bg-pine px-4 pb-5 pt-4 text-sheet" style={{ paddingBottom: "max(20px, env(safe-area-inset-bottom))" }}>
      <header className="mx-auto flex w-full max-w-[440px] items-center justify-between">
        <Link href={`/a/${code}`} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-pine-2" aria-label={t("Back to the group")}><ArrowLeft className="h-5 w-5 rtl:-scale-x-100" /></Link>
        <Logo href="/" light size={24} />
        <span className="min-w-11 text-end text-[15px] font-bold tabular" aria-live="polite">
          {d && d.round === 1 && !finished && recs.length > 0 ? t("{a} / {b}", { a: index + 1, b: recs.length }) : ""}
        </span>
      </header>
      {d && d.round === 1 && recs.length > 0 && (
        <div dir="ltr" className="mx-auto mt-3 flex w-full max-w-[440px] gap-1" aria-hidden="true">
          {recs.map((r, i) => <span key={r.place.id} className={`h-1 flex-1 rounded-full ${i < (index === -1 ? recs.length : index) ? "bg-peach" : "bg-pine-2"}`} />)}
        </div>
      )}

      <main className="mt-4 flex min-h-0 flex-1 flex-col" style={{ minHeight: 560 }}>
        {!d ? (
          <div className="grid flex-1 place-items-center"><LoaderCircle className="h-7 w-7 animate-spin" aria-label={t("Loading")} /></div>
        ) : finished ? (
          <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-forest"><Check className="h-10 w-10" aria-hidden="true" /></span>
            <h1 className="display mt-6 text-[clamp(2.2rem,6vw,3rem)] font-semibold">{t("You're all set!")}</h1>
            <p className="mt-2 text-[17px] text-sheet/80">{t("Your votes are in. We're waiting for the rest of the group.")}</p>
            <p className="mt-6 text-[15px] font-semibold tabular" aria-live="polite">{t("{a} of {b} finished", { a: doneCount, b: d.members.length })}</p>
            <div className="mt-2 h-2 w-64 overflow-hidden rounded-full bg-pine-2"><div className="h-full rounded-full bg-peach transition-[width] duration-500" style={{ width: `${(doneCount / d.members.length) * 100}%` }} /></div>
            {d.round === 1 && <button className="btn mt-6 text-sheet/85 hover:bg-pine-2" onClick={undo} disabled={busy}><Undo2 className="h-4 w-4" aria-hidden="true" /> {t("Change my last vote")}</button>}
            <Link href={`/a/${code}`} className="btn mt-2 border border-sheet/30 text-sheet hover:bg-sheet/10">{t("Back to the group")}</Link>
          </div>
        ) : d.round === 2 ? (
          <TieBreak recs={recs} busy={busy} onPick={(id) => vote(id, 1)} />
        ) : (
          <Deck recs={recs} index={index} onVote={vote} onUndo={undo} busy={busy} />
        )}
        {err && <p role="alert" className="mx-auto mt-3 max-w-[440px] rounded-xl bg-peach p-3 text-[14px] text-ink">{err}</p>}
      </main>
    </div>
  );
}
