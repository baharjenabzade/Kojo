// OpenStreetMap element → Kojo place. Shared by the live site (osm.ts) and the import script (scripts/build-places.mts),
// so both apply the same rules. The .ts import lets the script run with plain Node.
import { categorize } from "./categories.ts";
import type { Place } from "./types";

export type OsmElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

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
