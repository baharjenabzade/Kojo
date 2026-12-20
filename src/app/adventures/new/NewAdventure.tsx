"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LoaderCircle, MapPin, Minus, Plus } from "lucide-react";
import { CityPicker } from "@/components/CityPicker";
import { ShamsiDatePicker } from "@/components/ShamsiDatePicker";
import { api } from "@/lib/client";
import { OCCASIONS } from "@/lib/categories";
import { cityById, type City } from "@/lib/cities";
import { useT } from "@/components/Lang";
import { translate, type Lang } from "@/lib/i18n";

type Spot = { name: string; lat: number; lng: number };
const centre = (c: City, lang: Lang): Spot => ({ name: translate(lang, "Central {city}", { city: translate(lang, c.name) }), lat: c.lat, lng: c.lng });
const isoDay = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="meta mt-1">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-[13.5px] font-medium text-terracotta-deep">{error}</p>}
    </div>
  );
}

export function NewAdventure({ initialCity }: { initialCity: string }) {
  const router = useRouter();
  const t = useT();
  const params = useSearchParams();
  const [f, setF] = useState({
    name: "",
    hostName: "",
    // The dashboard calendar links here with ?date= for the day that was picked.
    date: /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") ?? "") && params.get("date")! >= isoDay(new Date()) ? params.get("date")! : isoDay(new Date(Date.now() + 86400000)),
    time: "18:00",
    groupSize: 4,
    initialPref: params.get("pref") ?? "",
    occasion: "",
  });
  const [city, setCity] = useState(() => cityById(initialCity));
  const [spot, setSpot] = useState<Spot>(() => centre(city, t.lang));
  const [spotQ, setSpotQ] = useState("");
  const [spots, setSpots] = useState<Spot[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");

  useEffect(() => {
    api<{ user: { name: string } | null }>("/api/me").then((j) => j.user?.name && setF((x) => ({ ...x, hostName: x.hostName || j.user!.name })));
  }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function findSpot() {
    if (!spotQ.trim()) return;
    try {
      const j = await api<{ results: typeof spots }>(`/api/geocode?q=${encodeURIComponent(`${spotQ}, ${city.name}`)}`);
      setSpots(j.results);
      if (!j.results.length) setErrors((e) => ({ ...e, spot: t("No match. Try a neighbourhood name.") }));
    } catch (e) {
      setErrors((x) => ({ ...x, spot: (e as Error).message }));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormErr("");
    try {
      const { code } = await api<{ code: string }>("/api/adventures", { ...f, city: city.name, lat: spot.lat, lng: spot.lng });
      router.push(`/a/${code}?new=1`);
    } catch (err) {
      const data = (err as Error & { data?: { errors?: Record<string, string> } }).data;
      if (data?.errors) {
        setErrors(data.errors);
        document.getElementById(Object.keys(data.errors)[0])?.focus();
      } else setFormErr((err as Error).message);
      setBusy(false);
    }
  }

  const inv = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-err` : undefined });

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field id="name" label={t("Adventure name")} error={errors.name}>
        <input id="name" className="field" value={f.name} onChange={set("name")} placeholder={t("Friday night out")} maxLength={60} {...inv("name")} />
      </Field>
      <Field id="hostName" label={t("Your nickname")} error={errors.hostName} hint={t("This is how the group sees you.")}>
        <input id="hostName" className="field" value={f.hostName} onChange={set("hostName")} placeholder={t("e.g. Sara")} maxLength={24} autoComplete="nickname" {...inv("hostName")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="date" label={t("Date")} error={errors.date}>
          {t.lang === "fa" ? (
            <ShamsiDatePicker id="date" value={f.date} min={isoDay(new Date())} onChange={(date) => setF({ ...f, date })} {...inv("date")} />
          ) : (
            <input id="date" type="date" className="field" value={f.date} min={isoDay(new Date())} onChange={set("date")} {...inv("date")} />
          )}
        </Field>
        <Field id="time" label={t("Time")} error={errors.time}>
          <input id="time" type="time" className="field" value={f.time} onChange={set("time")} {...inv("time")} />
        </Field>
      </div>
      <div>
        <span id="city-l" className="label">{t("City")}</span>
        <div aria-labelledby="city-l">
          <CityPicker
            value={city.id}
            onChange={(id) => {
              const c = cityById(id);
              setCity(c);
              setSpot(centre(c, t.lang));
              setSpots([]);
            }}
          />
        </div>
      </div>
      <Field id="spot-q" label={t("Meeting area")} error={errors.spot} hint={t("Kojo searches around: {place}", { place: spot.name })}>
        <div className="relative flex gap-2">
          <div className="relative flex-1">
            <MapPin className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              id="spot-q"
              className="field ps-10"
              value={spotQ}
              onChange={(e) => setSpotQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  findSpot();
                }
              }}
              placeholder={t("Neighbourhood, e.g. {example}", { example: t(city.example) })}
            />
          </div>
          <button type="button" className="btn btn-ghost" onClick={findSpot}>{t("Find")}</button>
          {spots.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-line bg-sheet shadow-[var(--shadow-float)]">
              {spots.map((s) => (
                <li key={`${s.lat}${s.lng}`}>
                  <button type="button" dir="auto" className="w-full px-4 py-3 text-start text-[14.5px] hover:bg-sand/60" onClick={() => { setSpot(s); setSpots([]); setSpotQ(""); setErrors((x) => ({ ...x, spot: "" })); }}>
                    {s.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Field>
      <Field id="groupSize" label={t("Group size")} error={errors.groupSize}>
        <div className="flex items-center gap-3">
          <button type="button" className="btn btn-ghost w-11 px-0" aria-label={t("One fewer person")} onClick={() => setF({ ...f, groupSize: Math.max(2, f.groupSize - 1) })}><Minus className="h-4 w-4" /></button>
          <input id="groupSize" inputMode="numeric" className="field w-20 text-center tabular" value={f.groupSize} onChange={(e) => setF({ ...f, groupSize: Number(e.target.value.replace(/\D/g, "")) || 0 })} {...inv("groupSize")} />
          <button type="button" className="btn btn-ghost w-11 px-0" aria-label={t("One more person")} onClick={() => setF({ ...f, groupSize: Math.min(30, f.groupSize + 1) })}><Plus className="h-4 w-4" /></button>
          <span className="meta">{t("people, including you")}</span>
        </div>
      </Field>
      <div>
        <span id="occasion-l" className="label">{t("Who's going? (optional)")}</span>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="occasion-l">
          {OCCASIONS.map((o) => (
            <button key={o.id} type="button" aria-pressed={f.occasion === o.id} className="chip min-h-11 px-4 text-[15px]" onClick={() => setF({ ...f, occasion: f.occasion === o.id ? "" : o.id })}>
              {t(o.label)}
            </button>
          ))}
        </div>
        <p className="meta mt-1">{t("Kojo leans toward places that suit the outing.")}</p>
      </div>
      <Field id="initialPref" label={t("Any idea to start with? (optional)")} hint={t("Kojo uses this as a hint, alongside everyone's answers.")}>
        <textarea id="initialPref" className="field min-h-20 py-3" value={f.initialPref} onChange={set("initialPref")} placeholder={t("Coffee and a walk, maybe a board game café…")} maxLength={200} />
      </Field>
      {formErr && <p role="alert" className="rounded-xl bg-peach/50 p-3 text-[14.5px] text-ink">{formErr}</p>}
      <button className="btn btn-primary h-13 w-full text-[16px]" disabled={busy}>
        {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />} {t("Create and get invite link")}
      </button>
    </form>
  );
}
