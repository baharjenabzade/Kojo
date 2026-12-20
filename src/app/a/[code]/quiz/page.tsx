"use client";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CloudCheck, LoaderCircle, LocateFixed, X } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useT } from "@/components/Lang";
import { CATEGORIES } from "@/lib/categories";
import { formatWhen, useAdventure } from "@/lib/client";
import type { CategoryId, Prefs } from "@/lib/types";

const BUDGETS = [
  { v: 1, label: "Keep it cheap", sub: "Free or close to it" },
  { v: 2, label: "Moderate", sub: "Everyday prices" },
  { v: 3, label: "Treat ourselves", sub: "A bit special" },
  { v: 4, label: "Anything goes", sub: "Money's no object" },
];
const DISTANCES = [
  { v: 1, label: "Walking distance", sub: "Up to 1 km" },
  { v: 3, label: "Short ride", sub: "Up to 3 km" },
  { v: 5, label: "Across town", sub: "Up to 5 km" },
  { v: 10, label: "Worth the trip", sub: "Up to 10 km" },
];
const MOODS = [
  { id: "cozy", label: "Cozy & quiet" },
  { id: "lively", label: "Lively & social" },
  { id: "outdoors", label: "Fresh air" },
  { id: "creative", label: "Creative & cultural" },
  { id: "new", label: "Something new" },
];
const PRIORITIES = [
  { id: "place", label: "The kind of place" },
  { id: "mood", label: "The vibe" },
  { id: "near", label: "A short trip" },
  { id: "open", label: "Open when we go" },
] as const;
const NEEDS = [
  { id: "vegetarian", label: "Vegetarian food" },
  { id: "vegan", label: "Vegan food" },
  { id: "halal", label: "Halal food" },
  { id: "wheelchair", label: "Wheelchair access" },
  { id: "kids", label: "Kid-friendly" },
];
const WHEN = [
  { id: "planned", label: "The planned time works" },
  { id: "earlier", label: "I'd prefer earlier" },
  { id: "later", label: "I'd prefer later" },
];

type Draft = { interests: CategoryId[]; budget?: number; distanceKm?: number; atmosphere: string[]; priorities: string[]; when?: string; constraints: string[]; notes: string; from?: { lat: number; lng: number } };
const STEPS = ["interests", "budget", "distance", "mood", "priorities", "when", "needs", "notes"] as const;

/** Optional start point, so Kojo can search where everyone's trip is short. Rounded on the server; never shown to others. */
function StartPoint({ value, onChange }: { value?: { lat: number; lng: number }; onChange: (v?: { lat: number; lng: number }) => void }) {
  const t = useT();
  const [state, setState] = useState<"idle" | "locating" | "denied">("idle");
  const locate = () => {
    if (!navigator.geolocation) return setState("denied");
    setState("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setState("idle"); onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      () => setState("denied"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 600_000 },
    );
  };
  return (
    <div className="mt-6 rounded-[16px] border border-line bg-paper p-4">
      <p className="font-bold text-pine">{t("Coming from somewhere else?")} <span className="meta font-normal">· {t("optional")}</span></p>
      <p className="mt-1 text-[14.5px] text-ink-soft">{t("Share where you're starting from and Kojo searches where everyone's trip is short. It's rounded to about 500 m and never shown to the group.")}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
        {value ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-go"><Check className="h-4 w-4" aria-hidden="true" /> {t("Start point added")}</span>
            <button type="button" className="btn btn-quiet" onClick={() => onChange(undefined)}><X className="h-4 w-4" aria-hidden="true" /> {t("Remove")}</button>
          </>
        ) : (
          <button type="button" className="btn border border-line bg-sheet text-pine hover:border-forest/50" disabled={state === "locating"} onClick={locate}>
            {state === "locating" ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LocateFixed className="h-4 w-4" aria-hidden="true" />} {t("Use my location")}
          </button>
        )}
        {state === "denied" && <span className="text-[14px] text-ink-soft">{t("Kojo couldn't get your location. You can skip this.")}</span>}
      </div>
    </div>
  );
}

function Choice({ on, onClick, children, role = "radio" }: { on: boolean; onClick: () => void; children: React.ReactNode; role?: "radio" | "checkbox" }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={on}
      onClick={onClick}
      className={`flex min-h-16 w-full items-center gap-3 rounded-[16px] border px-4 py-3 text-start transition-colors duration-150 ${on ? "border-forest bg-forest text-white" : "border-line bg-sheet text-ink hover:border-forest/50"}`}
    >
      {children}
      <span className={`ms-auto grid h-6 w-6 shrink-0 place-items-center rounded-full border ${on ? "border-white bg-white text-forest" : "border-line"}`} aria-hidden="true">
        {on && <Check className="h-4 w-4" />}
      </span>
    </button>
  );
}

export default function Quiz({ params }: { params: Promise<{ code: string }> }) {
  const code = use(params).code.toUpperCase();
  const t = useT();
  const { data: d, act } = useAdventure(code, 10000);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [err, setErr] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!d || draft) return;
    const p = d.me?.prefs ?? {};
    setDraft({
      interests: p.interests ?? [],
      budget: p.budget,
      distanceKm: p.distanceKm,
      atmosphere: p.atmosphere ?? [],
      priorities: p.priorities ?? [],
      when: p.when,
      constraints: p.constraints ?? [],
      notes: p.notes ?? "",
      from: p.from,
    });
  }, [d, draft]);

  useEffect(() => heading.current?.focus(), [step]);

  if (d && !d.isMember) {
    router.replace(`/a/${code}`);
    return null;
  }
  if (!d || !draft)
    return <AppShell><div className="sheet grid min-h-96 place-items-center"><LoaderCircle className="h-6 w-6 animate-spin text-forest" aria-label={t("Loading")} /></div></AppShell>;
  if (d.status !== "lobby")
    return (
      <AppShell>
        <div className="sheet mx-auto max-w-xl p-8">
          <h1 className="display text-[30px] font-semibold text-pine">{t("Answers are closed")}</h1>
          <p className="mt-2 text-ink-soft">{t("Discovery has already started for this adventure.")}</p>
          <Link href={`/a/${code}`} className="btn btn-primary mt-5">{t("Back to the group")}</Link>
        </div>
      </AppShell>
    );

  const update = (next: Draft) => {
    setDraft(next);
    setSaveState("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      act("prefs", { prefs: next, done: false })
        .then(() => setSaveState("saved"))
        .catch((e) => setErr(e.message));
    }, 500);
  };
  const toggle = <K extends "interests" | "atmosphere" | "constraints">(k: K, v: string) =>
    update({ ...draft, [k]: (draft[k] as string[]).includes(v) ? (draft[k] as string[]).filter((x) => x !== v) : [...(draft[k] as string[]), v] });

  // Up to two priorities: a third pick replaces the oldest.
  const togglePriority = (v: string) =>
    update({ ...draft, priorities: draft.priorities.includes(v) ? draft.priorities.filter((x) => x !== v) : [...draft.priorities, v].slice(-2) });

  const id = STEPS[step];
  const optional = id === "mood" || id === "priorities" || id === "needs" || id === "notes" || id === "when";
  const canNext = id === "interests" ? draft.interests.length > 0 : id === "budget" ? !!draft.budget : id === "distance" ? !!draft.distanceKm : true;
  const last = step === STEPS.length - 1;

  async function finish() {
    setErr("");
    clearTimeout(timer.current);
    try {
      await act("prefs", { prefs: draft as Partial<Prefs>, done: true });
      router.push(`/a/${code}`);
    } catch (e) {
      setErr((e as Error).message);
    }
  }
  const next = () => (last ? finish() : setStep(step + 1));

  return (
    <AppShell>
      <div className="sheet mx-auto max-w-2xl p-5 sm:p-10">
        <div className="flex items-center justify-between gap-3">
          <Link href={`/a/${code}`} className="btn btn-quiet -ms-2"><ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {d.name}</Link>
          <span className="meta flex items-center gap-1.5" role="status">
            {saveState === "saving" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : saveState === "saved" ? <CloudCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            {saveState === "saving" ? t("Saving…") : saveState === "saved" ? t("Saved") : ""}
          </span>
        </div>
        <div className="mt-4 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={t("Question {a} of {b}", { a: step + 1, b: STEPS.length })}>
          {STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-forest" : "bg-sand"}`} />)}
        </div>

        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (canNext) next();
          }}
        >
          <p className="meta tabular">{t("{a} of {b}", { a: step + 1, b: STEPS.length })}{optional ? ` · ${t("optional")}` : ""}</p>
          <h1 ref={heading} tabIndex={-1} className="display mt-1 text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-[1.08] text-pine outline-none">
            {{
              interests: t("What sounds fun?"),
              budget: t("What's your budget?"),
              distance: t("How far will you go?"),
              mood: t("What kind of vibe?"),
              priorities: t("What matters most?"),
              when: t("Planned for {when}. Does that work?", { when: formatWhen(d.date, d.time, t.lang) }),
              needs: t("Anything the whole group must respect?"),
              notes: t("Anything else Kojo should know?"),
            }[id]}
          </h1>
          {id === "interests" && <p className="mt-2 text-ink-soft">{t("Pick as many as you like.")}</p>}
          {id === "priorities" && <p className="mt-2 text-ink-soft">{t("Pick up to two. Kojo gives them more weight for you.")}</p>}
          {id === "needs" && <p className="mt-2 text-ink-soft">{t("These are rules, not wishes: places that don't meet them are left out.")}</p>}

          <div className="mt-6">
            {id === "interests" && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="group" aria-label={t("Interests")}>
                {CATEGORIES.map((c) => {
                  const on = draft.interests.includes(c.id);
                  return (
                    <button key={c.id} type="button" aria-pressed={on} onClick={() => toggle("interests", c.id)} className={`flex min-h-28 flex-col justify-between rounded-[16px] border p-3.5 text-start transition-colors ${on ? "border-forest bg-forest text-white" : "border-line bg-sheet text-pine hover:border-forest/50"}`}>
                      <CategoryIcon id={c.id} className="h-6 w-6" />
                      <span className="text-[15px] font-bold leading-tight">{t(c.label)}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {id === "budget" && (
              <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label={t("Budget")}>
                {BUDGETS.map((b) => (
                  <Choice key={b.v} on={draft.budget === b.v} onClick={() => update({ ...draft, budget: b.v })}>
                    <span dir="ltr" className="w-10 text-[17px] font-bold tabular">{"$".repeat(b.v)}</span>
                    <span><span className="block font-bold">{t(b.label)}</span><span className="text-[13.5px] opacity-80">{t(b.sub)}</span></span>
                  </Choice>
                ))}
              </div>
            )}
            {id === "distance" && (
              <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label={t("Distance")}>
                {DISTANCES.map((b) => (
                  <Choice key={b.v} on={draft.distanceKm === b.v} onClick={() => update({ ...draft, distanceKm: b.v })}>
                    <span><span className="block font-bold">{t(b.label)}</span><span className="text-[13.5px] opacity-80">{t(b.sub)}</span></span>
                  </Choice>
                ))}
              </div>
            )}
            {id === "distance" && <StartPoint value={draft.from} onChange={(from) => update({ ...draft, from })} />}
            {id === "mood" && (
              <div className="flex flex-wrap gap-2" role="group" aria-label={t("Vibe")}>
                {MOODS.map((m) => <button key={m.id} type="button" aria-pressed={draft.atmosphere.includes(m.id)} className="chip min-h-12 px-4 text-[15px]" onClick={() => toggle("atmosphere", m.id)}>{t(m.label)}</button>)}
              </div>
            )}
            {id === "priorities" && (
              <div className="flex flex-wrap gap-2" role="group" aria-label={t("What matters most?")}>
                {PRIORITIES.map((m) => <button key={m.id} type="button" aria-pressed={draft.priorities.includes(m.id)} className="chip min-h-12 px-4 text-[15px]" onClick={() => togglePriority(m.id)}>{t(m.label)}</button>)}
              </div>
            )}
            {id === "when" && (
              <div className="grid gap-2.5" role="radiogroup" aria-label={t("Timing")}>
                {WHEN.map((w) => <Choice key={w.id} on={draft.when === w.id} onClick={() => update({ ...draft, when: w.id })}><span className="font-bold">{t(w.label)}</span></Choice>)}
              </div>
            )}
            {id === "needs" && (
              <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label={t("Group needs")}>
                {NEEDS.map((n) => <Choice key={n.id} role="checkbox" on={draft.constraints.includes(n.id)} onClick={() => toggle("constraints", n.id)}><span className="font-bold">{t(n.label)}</span></Choice>)}
              </div>
            )}
            {id === "notes" && (
              <div>
                <label htmlFor="notes" className="sr-only">{t("Notes for Kojo")}</label>
                <textarea id="notes" className="field min-h-32 py-3" maxLength={300} value={draft.notes} onChange={(e) => update({ ...draft, notes: e.target.value })} placeholder={t("e.g. One of us just moved here and wants to see the old city.")} />
                <p className="meta mt-1 text-end tabular">{t("{a}/{b}", { a: draft.notes.length, b: 300 })}</p>
              </div>
            )}
          </div>

          {err && <p role="alert" className="mt-4 rounded-xl bg-peach/60 p-3 text-[14.5px]">{err}</p>}

          <div className="mt-8 flex items-center gap-2">
            {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t("Back")}</button>}
            <div className="ms-auto flex gap-2">
              {optional && !last && <button type="button" className="btn btn-quiet" onClick={() => setStep(step + 1)}>{t("Skip")}</button>}
              <button className="btn btn-primary min-w-32" disabled={!canNext}>
                {last ? t("Done") : t("Next")} {last ? <Check className="h-4 w-4" aria-hidden="true" /> : <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
