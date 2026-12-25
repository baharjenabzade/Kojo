import { OCCASIONS } from "@/lib/categories";
import { createAdventure, lastMessage, myAdventures, winnerPlace } from "@/lib/adventure";
import { handle } from "@/lib/http";
import { TEHRAN } from "@/lib/osm";
import { currentUser, ensureUser } from "@/lib/session";
import { getT } from "@/lib/lang";
import { clientIp, DAY, limit } from "@/lib/limit";

export const GET = () =>
  handle(async () => {
    const user = await currentUser();
    if (!user) return { adventures: [] };
    return {
      adventures: await Promise.all((await myAdventures(user.id)).map(async (a) => ({
        code: a.code, name: a.name, city: a.city, date: a.date, time: a.time, status: a.status,
        members: a.members, createdAt: a.created_at, isHost: a.host_id === user.id, winner: await winnerPlace(a), lastMessage: await lastMessage(a.id),
      }))),
    };
  });

type Body = { name?: string; hostName?: string; city?: string; lat?: number; lng?: number; date?: string; time?: string; groupSize?: number; initialPref?: string; occasion?: string };

export const POST = (req: Request) =>
  handle(async () => {
    const b = (await req.json()) as Body;
    const t = await getT();
    const errors: Record<string, string> = {};
    if (!b.name?.trim()) errors.name = t("Give your adventure a name.");
    if (!b.hostName?.trim()) errors.hostName = t("Tell the group who's hosting.");
    if (!b.date || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) errors.date = t("Pick a date.");
    else if (b.date < new Date().toISOString().slice(0, 10)) errors.date = t("That date has passed.");
    if (!b.time || !/^\d{2}:\d{2}$/.test(b.time)) errors.time = t("Pick a time.");
    const size = Number(b.groupSize);
    if (!Number.isInteger(size) || size < 2 || size > 30) errors.groupSize = t("Groups are 2 to 30 people.");
    if (Object.keys(errors).length) return Response.json({ errors }, { status: 422 });
    // Each plan can run discovery, which calls Claude: cap how many one visitor can make.
    await limit(`plan:${await clientIp()}`, 20, DAY, "You've made a lot of plans today. Try again tomorrow.");
    const user = await ensureUser(b.hostName);
    const code = await createAdventure(user, {
      name: b.name!.trim().slice(0, 60),
      city: (b.city || TEHRAN.name).trim().slice(0, 60),
      lat: Number.isFinite(b.lat) ? b.lat! : TEHRAN.lat,
      lng: Number.isFinite(b.lng) ? b.lng! : TEHRAN.lng,
      date: b.date!,
      time: b.time!,
      groupSize: size,
      initialPref: (b.initialPref || "").trim().slice(0, 200),
      occasion: OCCASIONS.some((o) => o.id === b.occasion) ? b.occasion! : null,
    });
    return { code };
  });
