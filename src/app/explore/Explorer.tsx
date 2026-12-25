"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Crosshair, Info, LoaderCircle, MapPin, RefreshCw, Search, X } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { OpenBadge, PlaceCard, placeHref, type CardPlace } from "@/components/PlaceCard";
import { PlaceArt } from "@/components/PlaceArt";
import { SaveButton } from "@/components/SaveButton";
import { CityPicker } from "@/components/CityPicker";
import { CATEGORIES } from "@/lib/categories";
import { cityById } from "@/lib/cities";
import { api } from "@/lib/client";
import { useLang, useT } from "@/components/Lang";
import { fmtKm, kindLabel, placeName, translate } from "@/lib/i18n";
import type { CategoryId } from "@/lib/types";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <MapLoading />,
});

const RADII = [1, 2, 3, 5, 8];

function MapLoading() {
  const t = useT();
  return <div className="grid h-full place-items-center bg-sand text-ink-soft">{t("Loading map…")}</div>;
}

export function Explorer({ initialCity }: { initialCity: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const t = useT();
  const lang = useLang();
  const [city, setCity] = useState(() => cityById(params.get("city") ?? initialCity));
  const [area, setArea] = useState<{ name: string; lat: number; lng: number }>(() => ({ name: city.name, lat: Number(params.get("lat")) || city.lat, lng: Number(params.get("lng")) || city.lng }));
  const [cats, setCats] = useState<CategoryId[]>(() => (params.get("cats") || "").split(",").filter((c) => CATEGORIES.some((x) => x.id === c)) as CategoryId[]);
  const [radius, setRadius] = useState(2);
  const [openOnly, setOpenOnly] = useState(false);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [places, setPlaces] = useState<CardPlace[] | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [query, setQuery] = useState(params.get("q") || "");
  const [geo, setGeo] = useState<{ name: string; lat: number; lng: number }[]>([]);
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoMsg, setGeoMsg] = useState("");
  const [nonce, setNonce] = useState(0);

  const searchArea = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setGeoBusy(true);
    setGeoMsg("");
    try {
      const j = await api<{ results: typeof geo }>(`/api/geocode?q=${encodeURIComponent(q.includes(city.name) ? q : `${q}, ${city.name}`)}`);
      setGeo(j.results);
      if (!j.results.length) setGeoMsg(translate(lang, "No area called “{q}” found. Try a neighbourhood or street name.", { q }));
    } catch (e) {
      setGeoMsg((e as Error).message);
    } finally {
      setGeoBusy(false);
    }
  }, [city, lang]);

  useEffect(() => {
    const q = params.get("q");
    if (q) searchArea(q);
  }, [params, searchArea]);

  useEffect(() => {
    let live = true;
    setPlaces(null);
    setError("");
    const qs = new URLSearchParams({ lat: String(area.lat), lng: String(area.lng), radius: String(radius), cats: cats.join(","), limit: "300", images: "16" });
    if (openOnly) qs.set("open", "1");
    if (photosOnly) qs.set("photos", "1");
    api<{ places: CardPlace[] }>(`/api/places?${qs}`)
      .then((j) => live && setPlaces(j.places))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [area, cats, radius, openOnly, photosOnly, nonce]);

  useEffect(() => {
    const qs = new URLSearchParams({ city: city.id });
    if (cats.length) qs.set("cats", cats.join(","));
    if (area.lat !== city.lat) qs.set("lat", area.lat.toFixed(5)), qs.set("lng", area.lng.toFixed(5));
    router.replace(`/explore?${qs}`, { scroll: false });
  }, [cats, area, city, router]);

  const toggleCat = (id: CategoryId) => setCats((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const sel = useMemo(() => places?.find((p) => p.id === selected), [places, selected]);
  const moved = mapCenter && Math.hypot(mapCenter.lat - area.lat, (mapCenter.lng - area.lng) * 0.8) > 0.006;

  function locate() {
    if (!navigator.geolocation) return setGeoMsg(t("Your browser can't share location."));
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoBusy(false);
        setArea({ name: "Near you", lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setGeoBusy(false);
        setGeoMsg(t("Location permission was declined. Search an area instead."));
      },
      { timeout: 10000 },
    );
  }

  return (
    <div className="sheet grid gap-4 p-3 sm:p-4 lg:grid-cols-12 lg:gap-5 lg:p-5">
      <div className="order-2 min-w-0 lg:order-1 lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <h1 className="display text-[clamp(2rem,3.5vw,2.75rem)] font-semibold leading-tight text-pine">{t("Explore {area}", { area: t(area.name) })}</h1>
          <CityPicker
            value={city.id}
            onChange={(id) => {
              const c = cityById(id);
              setCity(c);
              setArea({ name: c.name, lat: c.lat, lng: c.lng });
              setGeo([]);
              setSelected(null);
            }}
          />
        </div>

        <form
          role="search"
          className="relative mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            searchArea(query);
          }}
        >
          <label htmlFor="area" className="sr-only">{t("Search a neighbourhood or street")}</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
              <input id="area" className="field ps-10" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Neighbourhood or street, e.g. {example}", { example: t(city.example) })} autoComplete="off" />
            </div>
            <button className="btn btn-pine" disabled={geoBusy}>{geoBusy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : t("Go")}</button>
            <button type="button" className="btn btn-ghost px-3" onClick={locate} aria-label={t("Use my location")}><Crosshair className="h-4 w-4" aria-hidden="true" /></button>
          </div>
          {geoMsg && <p role="status" className="mt-2 text-[13.5px] text-terracotta-deep">{geoMsg}</p>}
          {geo.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-[1200] mt-2 overflow-hidden rounded-2xl border border-line bg-sheet shadow-[var(--shadow-float)]">
              {geo.map((g) => (
                <li key={`${g.lat},${g.lng}`}>
                  <button
                    type="button"
                    dir="auto" className="flex w-full items-center gap-2 px-4 py-3 text-start text-[14.5px] hover:bg-sand/60"
                    onClick={() => {
                      setArea(g);
                      setGeo([]);
                      setQuery("");
                    }}
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" /> {g.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        <fieldset className="mt-4">
          <legend className="label">{t("Categories")}</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" aria-pressed={cats.includes(c.id)} className="chip" onClick={() => toggleCat(c.id)}>
                <CategoryIcon id={c.id} className="h-4 w-4" /> {t(c.short)}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 flex flex-wrap items-end gap-x-5 gap-y-3">
          <fieldset>
            <legend className="label">{t("Distance")}</legend>
            <div className="flex rounded-[12px] border border-line bg-sheet p-1" role="radiogroup" aria-label={t("Distance")}>
              {RADII.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={radius === r} onClick={() => setRadius(r)} className={`h-9 rounded-[9px] px-3 text-[14px] font-semibold tabular ${radius === r ? "bg-pine text-sheet" : "text-ink-soft hover:text-pine"}`}>
                  {fmtKm(r, t.lang).replace(/[.٫]0/, "")}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex gap-2">
            <button type="button" className="chip" aria-pressed={openOnly} onClick={() => setOpenOnly((v) => !v)}>{t("Open now")}</button>
            <button type="button" className="chip" aria-pressed={photosOnly} onClick={() => setPhotosOnly((v) => !v)}>{t("Has photo")}</button>
          </div>
        </div>
        <p className="meta mt-3 flex items-start gap-1.5"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {t("Open map data has no ratings or prices, so Kojo doesn't show or filter by them. “Open now” uses listed hours only.")}</p>

        <div className="mt-5" aria-live="polite" aria-busy={!places && !error}>
          {error ? (
            <div className="rounded-2xl bg-sand/60 p-5">
              <p className="text-[15px]">{error}</p>
              <button className="btn btn-ghost mt-3" onClick={() => setNonce((n) => n + 1)}><RefreshCw className="h-4 w-4" aria-hidden="true" /> {t("Try again")}</button>
            </div>
          ) : !places ? (
            <div className="flex items-center gap-3 rounded-2xl bg-sage/50 p-5 text-[15px] text-pine">
              <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> {t("Reading the city map… the first search of an area can take a little while.")}
            </div>
          ) : places.length === 0 ? (
            <div className="rounded-2xl bg-sage/50 p-5">
              <p className="font-semibold text-pine">{t("Nothing matches here.")}</p>
              <p className="mt-1 text-[14.5px] text-ink-soft">{t("Try a longer distance, fewer filters, or another neighbourhood.")}</p>
            </div>
          ) : (
            <>
              <p className="meta mb-3 px-1">{t("{n} places within {km}", { n: places.length, km: fmtKm(radius, t.lang).replace(/[.٫]0/, "") })}</p>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-h-[calc(100dvh-25rem)] lg:overflow-y-auto lg:pe-1">
                {places.slice(0, 60).map((p) => (
                  <li key={p.id} onMouseEnter={() => setSelected(p.id)} onFocus={() => setSelected(p.id)}>
                    <PlaceCard p={p} compact />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="order-1 lg:order-2 lg:col-span-7">
        <div className="relative h-[46vh] overflow-hidden rounded-[var(--radius-panel)] border border-line lg:sticky lg:top-4 lg:h-[calc(100dvh-8.5rem)]">
          <MapView center={area} places={places ?? []} selected={selected} onSelect={setSelected} radiusKm={radius} onMoveEnd={setMapCenter} />
          {moved && (
            <button className="btn btn-pine absolute left-1/2 top-3 z-[500] -translate-x-1/2 shadow-[var(--shadow-float)]" onClick={() => mapCenter && setArea({ name: "this area", ...mapCenter })}>
              <Search className="h-4 w-4" aria-hidden="true" /> {t("Search this area")}
            </button>
          )}
          {sel && (
            <article className="absolute inset-x-3 bottom-3 z-[500] flex gap-3 rounded-[20px] bg-sheet p-2.5 shadow-[var(--shadow-float)] sm:start-auto sm:w-[380px]">
              <PlaceArt place={sel} className="h-24 w-24 shrink-0 rounded-[14px]" />
              <div className="min-w-0 flex-1 py-0.5">
                <p className="meta truncate capitalize">{kindLabel(sel.kind, t.lang)}{sel.distanceKm != null && <> · <span className="tabular">{fmtKm(sel.distanceKm, t.lang)}</span></>}</p>
                <h2 dir="auto" className="display truncate text-[18px] font-semibold text-pine">{placeName(sel, t.lang)}</h2>
                <OpenBadge open={sel.openNow} />
                <div className="mt-1.5 flex gap-1.5">
                  <Link href={placeHref(sel)} className="btn btn-primary h-9 min-h-0 px-3 text-[13.5px]">{t("Details")} <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" /></Link>
                  <SaveButton placeId={sel.id} compact />
                </div>
              </div>
              <button className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-sand" onClick={() => setSelected(null)} aria-label={t("Close place preview")}><X className="h-4 w-4" /></button>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
