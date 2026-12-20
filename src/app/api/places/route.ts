import { handle, num } from "@/lib/http";
import { iranNow, isOpenAt } from "@/lib/hours";
import { attachImages, searchPlaces, TEHRAN } from "@/lib/osm";
import type { CategoryId } from "@/lib/types";

export const GET = (req: Request) =>
  handle(async () => {
    const q = new URL(req.url).searchParams;
    const cats = (q.get("cats") || "").split(",").filter(Boolean) as CategoryId[];
    let places = await searchPlaces({
      lat: num(q.get("lat"), TEHRAN.lat),
      lng: num(q.get("lng"), TEHRAN.lng),
      radiusKm: num(q.get("radius"), 3),
      categories: cats,
      limit: num(q.get("limit"), 150),
    });
    const now = iranNow();
    let withOpen = places.map((p) => ({ ...p, openNow: isOpenAt(p, now) }));
    if (q.get("open") === "1") withOpen = withOpen.filter((p) => p.openNow === true);
    if (q.get("photos") === "1") withOpen = withOpen.filter((p) => p.wikidata || p.commons);
    const n = num(q.get("images"), 0);
    if (n > 0) {
      const head = await attachImages(withOpen.slice(0, n));
      withOpen = [...head, ...withOpen.slice(n)];
    }
    places = withOpen;
    return { places: withOpen };
  });
