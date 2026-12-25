import { handle, num } from "@/lib/http";
import { iranNow, isOpenAt } from "@/lib/hours";
import { clientIp, limit, MINUTE } from "@/lib/limit";
import { attachImages, searchPlaces, TEHRAN } from "@/lib/osm";
import type { CategoryId } from "@/lib/types";

export const GET = (req: Request) =>
  handle(async () => {
    const q = new URL(req.url).searchParams;
    await limit(`places:${await clientIp()}`, 120, MINUTE);
    const cats = (q.get("cats") || "").split(",").filter(Boolean) as CategoryId[];
    let places = await searchPlaces({
      lat: num(q.get("lat"), TEHRAN.lat),
      lng: num(q.get("lng"), TEHRAN.lng),
      radiusKm: num(q.get("radius"), 3),
      categories: cats,
      limit: Math.min(num(q.get("limit"), 150), 300),
    });
    const now = iranNow();
    let withOpen = places.map((p) => ({ ...p, openNow: isOpenAt(p, now) }));
    if (q.get("open") === "1") withOpen = withOpen.filter((p) => p.openNow === true);
    if (q.get("photos") === "1") withOpen = withOpen.filter((p) => p.wikidata || p.commons);
    const n = Math.min(num(q.get("images"), 0), 24); // each image may cost a Wikidata + Commons lookup
    if (n > 0) {
      const head = await attachImages(withOpen.slice(0, n));
      withOpen = [...head, ...withOpen.slice(n)];
    }
    places = withOpen;
    return { places: withOpen };
  }, PUBLIC_CACHE);

// Same answer for everyone, so Netlify's CDN may serve it for a few minutes.
const PUBLIC_CACHE = { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } };
