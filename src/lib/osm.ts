import { after } from "next/server";
import { batch, db } from "./db";
import { CATEGORIES, categorize } from "./categories";
import { searchArea } from "./area";
import type { CategoryId, Place } from "./types";

// Wikimedia and OSM ask automated clients for an identifying UA; keep it generic.
const UA = "Kojo/0.1 (city discovery prototype)";
// Public mirrors; the main one is often at capacity, so try them in turn with backoff.
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
// A healthy server answers a city-area query in a few seconds; past this, fall back rather than keep people waiting.
const OVERPASS_BUDGET_MS = 7_000;

export const TEHRAN = { name: "Tehran", lat: 35.7006, lng: 51.4013 };

async function cacheGet<T>(key: string, maxAgeMs: number): Promise<T | undefined> {
  const row = (await db.prepare("SELECT json, fetched_at FROM place_cache WHERE key = ?").get(key)) as
    | { json: string; fetched_at: number }
    | undefined;
  if (row && Date.now() - row.fetched_at < maxAgeMs) return JSON.parse(row.json) as T;
}
async function cacheSet(key: string, value: unknown) {
  await cacheSetMany([[key, value]]);
}
/** One round trip for many keys (matters on a remote database). */
async function cacheSetMany(entries: [string, unknown][]) {
  if (!entries.length) return;
  const now = Date.now();
  await batch(entries.map(([k, v]) => db.prepare("INSERT OR REPLACE INTO place_cache (key, json, fetched_at) VALUES (?, ?, ?)").bind(k, JSON.stringify(v), now)));
}
async function cacheGetMany<T>(keys: string[], maxAgeMs: number) {
  const out = new Map<string, T>();
  if (!keys.length) return out;
  const rows = (await db.prepare(`SELECT key, json, fetched_at FROM place_cache WHERE key IN (${keys.map(() => "?").join(",")})`).all(...keys)) as { key: string; json: string; fetched_at: number }[];
  for (const r of rows) if (Date.now() - r.fetched_at < maxAgeMs) out.set(r.key, JSON.parse(r.json) as T);
  return out;
}

type OsmElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

async function overpass(query: string): Promise<OsmElement[]> {
  // Hedged requests: start the next mirror every 4s until one returns valid JSON; cancel the rest.
  const stop = new AbortController();
  const attempt = async (url: string, i: number) => {
    await new Promise((r) => setTimeout(r, i * 3000));
    if (stop.signal.aborted) throw new Error("cancelled");
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json", "User-Agent": UA },
      body: "data=" + encodeURIComponent(query),
      signal: AbortSignal.any([stop.signal, AbortSignal.timeout(OVERPASS_BUDGET_MS - i * 3000)]),
    });
    const text = await res.text();
    if (!res.ok || !text.trimStart().startsWith("{")) throw new Error(`${new URL(url).host} ${res.status}`);
    const json = JSON.parse(text) as { elements: OsmElement[]; remark?: string };
    if (json.remark?.includes("runtime error")) throw new Error(json.remark);
    return json.elements;
  };
  try {
    return await Promise.any(OVERPASS.map(attempt));
  } catch (e) {
    console.error("[kojo] Overpass failed:", (e as AggregateError).errors?.map(String));
    throw new Error("The city map didn't answer just now. Please try again in a moment.");
  } finally {
    stop.abort();
  }
}

export function toPlace(el: OsmElement): Place | null {
  const t = el.tags ?? {};
  const name = t["name:en"] || t.name;
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!name || lat == null || lng == null) return null;
  const cat = categorize(t);
  if (!cat) return null;
  const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
  const address = t["addr:full"] || [street, t["addr:district"] || t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || undefined;
  const website = t.website || t["contact:website"] || t.url;
  return {
    id: `${el.type}/${el.id}`,
    name,
    nameLocal: t.name && t.name !== name ? t.name : undefined,
    category: cat.category,
    kind: cat.kind,
    lat,
    lng,
    address,
    openingHours: t.opening_hours,
    website: website && /^https?:\/\//.test(website) ? website : website ? `https://${website}` : undefined,
    phone: t.phone || t["contact:phone"],
    cuisine: t.cuisine?.replace(/_/g, " ").replace(/;/g, ", "),
    wheelchair: t.wheelchair,
    diet: { vegetarian: t["diet:vegetarian"], vegan: t["diet:vegan"], halal: t["diet:halal"] },
    outdoorSeating: t.outdoor_seating === "yes" ? true : undefined,
    description: t["description:en"] || t.description,
    wikidata: t.wikidata,
    commons: t.wikimedia_commons?.startsWith("File:") ? t.wikimedia_commons : t.image?.match(/(File:[^?#]+)/)?.[1],
  };
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

const FRESH_MS = 3 * 24 * 3600_000; // places barely change; refetch after 3 days
const STALE_MS = 60 * 24 * 3600_000; // older than that, still serve it while a refresh runs
const FALLBACK_FRESH_MS = 3600_000; // a partial Nominatim answer: try Overpass again within the hour
/** One in-flight fetch per area, so double clicks and parallel requests share it. */
const inflight = new Map<string, Promise<Place[]>>();

async function fetchArea(area: ReturnType<typeof searchArea>, centre: { lat: number; lng: number }, first: CategoryId[]) {
  const cats = area.ids.length ? CATEGORIES.filter((c) => area.ids.includes(c.id)) : CATEGORIES;
  const body = cats.flatMap((c) => c.osm.map((f) => `nwr${f}["name"](around:${area.radiusM},${area.lat},${area.lng});`)).join("\n");
  const query = `[out:json][timeout:25];(\n${body}\n);out center tags 600;`;
  // Overpass is complete but often overloaded; if it hasn't answered in 2.5 s, start the Nominatim fallback alongside it.
  const done = { v: false };
  const fast = overpass(query).then((els) => ({ els, partial: false }));
  const slow = new Promise<void>((r) => setTimeout(r, 2500)).then(() => {
    if (done.v) throw new Error("not needed");
    return nominatimArea(cats.map((c) => c.id), centre.lat, centre.lng, area.radiusM / 1000, first, done).then((els) => ({ els, partial: true }));
  });
  slow.catch(() => {}); // unused when Overpass wins
  // Prefer Overpass whenever it succeeds; take the fallback only once Overpass has failed.
  const { els, partial } = await fast.catch(() => slow).finally(() => (done.v = true));
  const seen = new Set<string>();
  const places = els.map(toPlace).filter((p): p is Place => !!p && !seen.has(p.id) && !!seen.add(p.id));
  // A partial answer is stored as already a bit old, so the next visit after an hour retries Overpass.
  const at = partial ? Date.now() - FRESH_MS + FALLBACK_FRESH_MS : Date.now();
  await batch([
    db.prepare("INSERT OR REPLACE INTO place_cache (key, json, fetched_at) VALUES (?, ?, ?)").bind(area.key, JSON.stringify(places), at),
    ...places.map((p) => db.prepare("INSERT OR REPLACE INTO place_cache (key, json, fetched_at) VALUES (?, ?, ?)").bind("p:" + p.id, JSON.stringify(p), Date.now())),
  ]);
  return places;
}

function areaPlaces(area: ReturnType<typeof searchArea>, centre: { lat: number; lng: number }, first: CategoryId[] = []) {
  let p = inflight.get(area.key);
  if (!p) {
    p = fetchArea(area, centre, first).finally(() => inflight.delete(area.key));
    inflight.set(area.key, p);
  }
  return p;
}

/** Real places around a point, from OpenStreetMap. Served from a shared area cache; stale areas refresh in the background. */
export async function searchPlaces(opts: { lat: number; lng: number; radiusKm: number; categories?: CategoryId[]; limit?: number }) {
  const centre = { lat: opts.lat, lng: opts.lng };
  const area = searchArea(opts.lat, opts.lng, opts.radiusKm, opts.categories);
  const row = (await db.prepare("SELECT json, fetched_at FROM place_cache WHERE key = ?").get(area.key)) as { json: string; fetched_at: number } | undefined;
  const age = row ? Date.now() - row.fetched_at : Infinity;
  let places: Place[];
  if (row && age < STALE_MS) {
    places = JSON.parse(row.json) as Place[];
    // Old but usable: answer now, refresh for the next visitor.
    // after() keeps the refresh alive on serverless once the response is sent.
    if (age >= FRESH_MS) after(() => areaPlaces(area, centre).then(() => {}, () => {}));
  } else {
    places = await areaPlaces(area, centre, opts.categories);
  }
  const r = Math.min(Math.max(opts.radiusKm, 0.5), 15);
  return places
    .filter((p) => !opts.categories?.length || opts.categories.includes(p.category))
    .map((p) => ({ ...p, distanceKm: distanceKm(centre, p) }))
    .filter((p) => p.distanceKm <= r)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, opts.limit ?? 300);
}

export async function getPlace(id: string): Promise<Place | null> {
  if (!/^(node|way|relation)\/\d+$/.test(id)) return null;
  let place = await cacheGet<Place>("p:" + id, 7 * 24 * 3600_000);
  if (!place) {
    const [type, num] = id.split("/");
    const els = await overpass(`[out:json][timeout:20];${type}(${num});out center tags;`).catch(() => nominatimLookup(type, num));
    place = els[0] ? toPlace(els[0]) ?? undefined : undefined;
    if (!place) return null;
    await cacheSet("p:" + id, place);
  }
  const [withImage] = await attachImages([place]);
  return withImage;
}

/** Attach real Wikimedia photos where OSM links one. Places without a linked image stay imageless. */
export async function attachImages<T extends Place>(places: T[]): Promise<T[]> {
  const cached = await cacheGetMany<Place["image"] | null>(places.map((p) => "img:" + p.id), 30 * 24 * 3600_000);
  const pending = places.filter((p) => !p.image && (p.commons || p.wikidata) && !cached.has("img:" + p.id));
  try {
    // 1. Wikidata P18 -> Commons file name
    const needQ = pending.filter((p) => !p.commons && p.wikidata);
    const qFile = new Map<string, string>();
    for (let i = 0; i < needQ.length; i += 40) {
      const ids = needQ.slice(i, i + 40).map((p) => p.wikidata).join("|");
      const res = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids}&props=claims&format=json`, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await res.json()) as { entities: Record<string, { claims?: { P18?: { mainsnak: { datavalue?: { value: string } } }[] } }> };
      for (const [q, ent] of Object.entries(json.entities ?? {})) {
        const file = ent.claims?.P18?.[0]?.mainsnak.datavalue?.value;
        if (file) qFile.set(q, "File:" + file);
      }
    }
    // 2. Commons file -> thumbnail URL + author credit
    const fileOf = (p: Place) => p.commons ?? (p.wikidata ? qFile.get(p.wikidata) : undefined);
    const files = [...new Set(pending.map(fileOf).filter(Boolean))] as string[];
    const info = new Map<string, Place["image"]>();
    for (let i = 0; i < files.length; i += 40) {
      const titles = files.slice(i, i + 40).map(encodeURIComponent).join("|");
      const res = await fetch(
        `https://commons.wikimedia.org/w/api.php?action=query&titles=${titles}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=960&format=json`,
        { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10_000) },
      );
      const json = (await res.json()) as {
        query?: {
          normalized?: { from: string; to: string }[];
          pages: Record<string, { title: string; imageinfo?: { thumburl: string; descriptionurl: string; extmetadata?: { Artist?: { value: string } } }[] }>;
        };
      };
      const norm = new Map((json.query?.normalized ?? []).map((n) => [n.to, n.from]));
      for (const page of Object.values(json.query?.pages ?? {})) {
        const ii = page.imageinfo?.[0];
        if (!ii?.thumburl) continue;
        const credit = (ii.extmetadata?.Artist?.value ?? "Wikimedia Commons").replace(/<[^>]+>/g, "").trim().slice(0, 80);
        const img = { url: ii.thumburl, credit: credit || "Wikimedia Commons", page: ii.descriptionurl };
        info.set(page.title, img);
        const from = norm.get(page.title);
        if (from) info.set(from, img);
      }
    }
    await cacheSetMany(
      pending.map((p): [string, Place["image"] | null] => {
        const f = fileOf(p);
        const img = (f ? info.get(f) : undefined) ?? null;
        cached.set("img:" + p.id, img);
        return ["img:" + p.id, img];
      }),
    );
  } catch {
    // Photos are optional; a Wikimedia outage must not break discovery.
  }
  return places.map((p) => {
    const img = cached.get("img:" + p.id);
    return img ? { ...p, image: img } : p;
  });
}

export type GeoResult = { name: string; lat: number; lng: number };

export async function geocode(q: string, lang: "fa" | "en" = "en"): Promise<GeoResult[]> {
  const key = `g:${lang}:` + q.trim().toLowerCase();
  const hit = await cacheGet<GeoResult[]>(key, 30 * 24 * 3600_000);
  if (hit) return hit;
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5&accept-language=${lang}`,
    { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10_000) },
  );
  if (!res.ok) throw new Error("Location search is unavailable right now.");
  const rows = (await res.json()) as { display_name: string; lat: string; lon: string }[];
  const out = rows.map((r) => ({ name: r.display_name.split(/[,،]/).slice(0, 2).join(lang === "fa" ? "،" : ","), lat: +r.lat, lng: +r.lon }));
  await cacheSet(key, out);
  return out;
}

// ---- Nominatim fallback (used when the public Overpass servers are overloaded) ----

const TERMS: Record<CategoryId, string[]> = {
  cafe: ["cafe"],
  restaurant: ["restaurant", "fast_food"],
  games: ["board game", "escape room", "arcade"],
  amusement: ["theme_park", "zoo", "water_park"],
  culture: ["museum", "gallery", "theatre"],
  outdoors: ["park", "garden"],
  entertainment: ["cinema", "bowling"],
  gems: ["attraction", "viewpoint"],
};

type NomRow = {
  osm_type: "node" | "way" | "relation";
  osm_id: number;
  lat: string;
  lon: string;
  category: string;
  type: string;
  name: string;
  address?: Record<string, string>;
  extratags?: Record<string, string> | null;
};

function nomToElement(r: NomRow): OsmElement {
  const a = r.address ?? {};
  const tags: Record<string, string> = { ...(r.extratags ?? {}), [r.category]: r.type, name: r.name };
  if (a.road) tags["addr:street"] = a.road;
  if (a.house_number) tags["addr:housenumber"] = a.house_number;
  if (a.neighbourhood || a.suburb) tags["addr:suburb"] = a.neighbourhood || a.suburb;
  if (a.city) tags["addr:city"] = a.city;
  return { type: r.osm_type, id: r.osm_id, lat: +r.lat, lon: +r.lon, tags };
}

let lastNominatim = 0;
async function nominatim(url: string): Promise<NomRow[]> {
  // Nominatim's usage policy: at most one request per second.
  const wait = lastNominatim + 1100 - Date.now();
  lastNominatim = Math.max(Date.now(), lastNominatim + 1100);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error("Nominatim " + res.status);
  return (await res.json()) as NomRow[];
}

/** Nominatim allows 1 request a second, so ask for the likeliest terms first and stop at the budget. */
const TERM_ORDER: CategoryId[] = ["cafe", "restaurant", "outdoors", "culture", "gems", "entertainment", "games", "amusement"];
const NOMINATIM_BUDGET_MS = 8000;

async function nominatimArea(cats: CategoryId[], lat: number, lng: number, radiusKm: number, first: CategoryId[] = [], cancel?: { v: boolean }): Promise<OsmElement[]> {
  const started = Date.now();
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
  const box = [lng - dLng, lat + dLat, lng + dLng, lat - dLat].map((v) => v.toFixed(3)).join(",");
  const out: OsmElement[] = [];
  let failures = 0;
  const order = [...new Set([...first, ...TERM_ORDER])].filter((c) => cats.includes(c));
  for (const term of order.flatMap((c) => TERMS[c])) {
    const key = `n:${term}:${box}`;
    let rows = await cacheGet<NomRow[]>(key, 24 * 3600_000);
    if (!rows) {
      // Out of time (or Overpass answered): return what we have; a partial area is retried within the hour.
      if (cancel?.v || Date.now() - started > NOMINATIM_BUDGET_MS) break;
      try {
        rows = await nominatim(
          `https://nominatim.openstreetmap.org/search?amenity=${encodeURIComponent(term)}&viewbox=${box}&bounded=1&format=jsonv2&extratags=1&addressdetails=1&limit=40&accept-language=en`,
        );
        await cacheSet(key, rows);
      } catch {
        failures++;
        continue;
      }
    }
    out.push(...rows.map(nomToElement));
  }
  if (!out.length && failures) throw new Error("The city map didn't answer just now. Please try again in a moment.");
  return out;
}

async function nominatimLookup(type: string, num: string): Promise<OsmElement[]> {
  const rows = await nominatim(
    `https://nominatim.openstreetmap.org/lookup?osm_ids=${type[0].toUpperCase()}${num}&format=jsonv2&extratags=1&addressdetails=1&accept-language=en`,
  );
  return rows.map(nomToElement);
}
