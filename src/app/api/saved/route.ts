import { db } from "@/lib/db";
import { nearestCity } from "@/lib/cities";
import { handle } from "@/lib/http";
import { getPlace } from "@/lib/osm";
import { currentUser, ensureUser } from "@/lib/session";
import type { Place } from "@/lib/types";

export const GET = () =>
  handle(async () => {
    const user = await currentUser();
    if (!user) return { saved: [] };
    const rows = (await db.prepare("SELECT place, collection, city, created_at FROM saved WHERE user_id = ? ORDER BY created_at DESC").all(user.id)) as {
      place: string; collection: string; city: string; created_at: number;
    }[];
    return { saved: rows.map((r) => ({ place: JSON.parse(r.place) as Place, collection: r.collection, city: r.city, savedAt: r.created_at })) };
  });

export const POST = (req: Request) =>
  handle(async () => {
    const { placeId, collection, city } = (await req.json()) as { placeId: string; collection?: string; city?: string };
    const place = await getPlace(placeId); // never trust place data from the client
    if (!place) throw new Error("We couldn't find that place.");
    const user = await ensureUser();
    await db.prepare(
      "INSERT INTO saved (user_id, place_id, place, collection, city, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, place_id) DO UPDATE SET collection = excluded.collection",
    ).run(user.id, place.id, JSON.stringify(place), (collection || "Favourites").trim().slice(0, 40), (city || nearestCity(place.lat, place.lng).name).slice(0, 60), Date.now());
    return { ok: true };
  });

export const DELETE = (req: Request) =>
  handle(async () => {
    const id = new URL(req.url).searchParams.get("id");
    const user = await currentUser();
    if (user && id) await db.prepare("DELETE FROM saved WHERE user_id = ? AND place_id = ?").run(user.id, id);
    return { ok: true };
  });
