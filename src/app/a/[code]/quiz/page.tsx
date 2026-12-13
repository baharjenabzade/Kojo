"use client";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CloudCheck, LoaderCircle } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { CategoryIcon } from "@/components/CategoryIcon";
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

type Draft = { interests: CategoryId[]; budget?: number; distanceKm?: number; atmosphere: string[]; when?: string; constraints: string[]; notes: string };
const STEPS = ["interests", "budget", "distance", "mood", "when", "needs", "notes"] as const;

function Choice({ on, onClick, children, role = "radio" }: { on: boolean; onClick: () => void; children: React.ReactNode; role?: "radio" | "checkbox" }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={on}
      onClick={onClick}
      className={`flex min-h-16 w-full items-center gap-3 rounded-[16px] border px-4 py-3 text-left transition-colors duration-150 ${on ? "border-forest bg-forest text-white" : "border-line bg-sheet text-ink hover:border-forest/50"}`}
    >
      {children}
      <span className={`ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-full border ${on ? "border-white bg-white text-forest" : "border-line"}`} aria-hidden="true">
        {on && <Check className="h-4 w-4" />}
      </span>
    </button>
  );
}

export default function Quiz({ params }: { params: Promise<{ code: string }> }) {
  const code = use(params).code.toUpperCase();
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
      when: p.when,
      constraints: p.constraints ?? [],
      notes: p.notes ?? "",
    });
  }, [d, draft]);

  useEffect(() => heading.current?.focus(), [step]);

  if (d && !d.isMember) {
    router.replace(`/a/${code}`);
    return null;
  }
  if (!d || !draft)
    return <AppShell><div className="sheet grid min-h-96 place-items-center"><LoaderCircle className="h-6 w-6 animate-spin text-forest" aria-label="Loading" /></div></AppShell>;
  if (d.status !== "lobby")
    return (
      <AppShell>
        <div className="sheet mx-auto max-w-xl p-8">
          <h1 className="display text-[30px] font-semibold text-pine">Answers are closed</h1>
          <p className="mt-2 text-ink-soft">Discovery has already started for this adventure.</p>
          <Link href={`/a/${code}`} className="btn btn-primary mt-5">Back to the group</Link>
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

  const id = STEPS[step];
  const optional = id === "mood" || id === "needs" || id === "notes" || id === "when";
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
          <Link href={`/a/${code}`} className="btn btn-quiet -ml-2"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> {d.name}</Link>
          <span className="meta flex items-center gap-1.5" role="status">
            {saveState === "saving" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : saveState === "saved" ? <CloudCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : ""}
          </span>
        </div>
        <div className="mt-4 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={`Question ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-forest" : "bg-sand"}`} />)}
        </div>

        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (canNext) next();
          }}
        >
          <p className="meta tabular">{step + 1} of {STEPS.length}{optional ? " · optional" : ""}</p>
          <h1 ref={heading} tabIndex={-1} className="display mt-1 text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-[1.08] text-pine outline-none">
            {{
              interests: "What sounds fun?",
              budget: "What's your budget?",
              distance: "How far will you go?",
              mood: "What kind of vibe?",
              when: `Planned for ${formatWhen(d.date, d.time)}. Does that work?`,
              needs: "Anything the whole group must respect?",
              notes: "Anything else Kojo should know?",
            }[id]}
          </h1>
          {id === "interests" && <p className="mt-2 text-ink-soft">Pick as many as you like.</p>}
          {id === "needs" && <p className="mt-2 text-ink-soft">These are rules, not wishes: places that don't meet them are left out.</p>}

          <div className="mt-6">
            {id === "interests" && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="group" aria-label="Interests">
                {CATEGORIES.map((c) => {
                  const on = draft.interests.includes(c.id);
                  return (
                    <button key={c.id} type="button" aria-pressed={on} onClick={() => toggle("interests", c.id)} className={`flex min-h-28 flex-col justify-between rounded-[16px] border p-3.5 text-left transition-colors ${on ? "border-forest bg-forest text-white" : "border-line bg-sheet text-pine hover:border-forest/50"}`}>
                      <CategoryIcon id={c.id} className="h-6 w-6" />
                      <span className="text-[15px] font-bold leading-tight">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {id === "budget" && (
              <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Budget">
                {BUDGETS.map((b) => (
                  <Choice key={b.v} on={draft.budget === b.v} onClick={() => update({ ...draft, budget: b.v })}>
                    <span className="w-10 text-[17px] font-bold tabular">{"$".repeat(b.v)}</span>
                    <span><span className="block font-bold">{b.label}</span><span className="text-[13.5px] opacity-80">{b.sub}</span></span>
                  </Choice>
                ))}
              </div>
            )}
            {id === "distance" && (
              <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Distance">
                {DISTANCES.map((b) => (
                  <Choice key={b.v} on={draft.distanceKm === b.v} onClick={() => update({ ...draft, distanceKm: b.v })}>
                    <span><span className="block font-bold">{b.label}</span><span className="text-[13.5px] opacity-80">{b.sub}</span></span>
                  </Choice>
                ))}
              </div>
            )}
            {id === "mood" && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Vibe">
                {MOODS.map((m) => <button key={m.id} type="button" aria-pressed={draft.atmosphere.includes(m.id)} className="chip min-h-12 px-4 text-[15px]" onClick={() => toggle("atmosphere", m.id)}>{m.label}</button>)}
              </div>
            )}
            {id === "when" && (
              <div className="grid gap-2.5" role="radiogroup" aria-label="Timing">
                {WHEN.map((w) => <Choice key={w.id} on={draft.when === w.id} onClick={() => update({ ...draft, when: w.id })}><span className="font-bold">{w.label}</span></Choice>)}
              </div>
            )}
            {id === "needs" && (
              <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Group needs">
                {NEEDS.map((n) => <Choice key={n.id} role="checkbox" on={draft.constraints.includes(n.id)} onClick={() => toggle("constraints", n.id)}><span className="font-bold">{n.label}</span></Choice>)}
              </div>
            )}
            {id === "notes" && (
              <div>
                <label htmlFor="notes" className="sr-only">Notes for Kojo</label>
                <textarea id="notes" className="field min-h-32 py-3" maxLength={300} value={draft.notes} onChange={(e) => update({ ...draft, notes: e.target.value })} placeholder="e.g. One of us just moved here and wants to see the old city." />
                <p className="meta mt-1 text-right tabular">{draft.notes.length}/300</p>
              </div>
            )}
          </div>

          {err && <p role="alert" className="mt-4 rounded-xl bg-peach/60 p-3 text-[14.5px]">{err}</p>}

          <div className="mt-8 flex items-center gap-2">
            {step > 0 && <button type="button" className="btn btn-ghost" onClick={() => setStep(step - 1)}><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back</button>}
            <div className="ml-auto flex gap-2">
              {optional && !last && <button type="button" className="btn btn-quiet" onClick={() => setStep(step + 1)}>Skip</button>}
              <button className="btn btn-primary min-w-32" disabled={!canNext}>
                {last ? "Done" : "Next"} {last ? <Check className="h-4 w-4" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
