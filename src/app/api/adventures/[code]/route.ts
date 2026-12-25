import {
  addExpense, byCode, markSeen, maybeAutoStart, closeVoting, hostDecide, isMember, recordVisit, join, pinPlace, removeExpense, savePrefs, sendMessage, setAnswerTimer,
  toggleReaction, startDiscovery, undoVote, viewState, vote,
} from "@/lib/adventure";
import { CATEGORIES } from "@/lib/categories";
import { handle } from "@/lib/http";
import { roundPoint } from "@/lib/meeting";
import { clientIp, HOUR, limit, MINUTE } from "@/lib/limit";
import { getPlace } from "@/lib/osm";
import { ATMOSPHERES, CONSTRAINTS } from "@/lib/recommend";
import { currentUser, ensureUser } from "@/lib/session";
import type { CategoryId, Prefs } from "@/lib/types";

type Ctx = { params: Promise<{ code: string }> };

async function load(ctx: Ctx) {
  const adv = await byCode((await ctx.params).code);
  if (!adv) {
    await limit(`code-miss:${await clientIp()}`, 30, HOUR); // slows down guessing codes
    throw new Error("We couldn't find an adventure with that code.");
  }
  return adv;
}

export const GET = (_req: Request, ctx: Ctx) =>
  handle(async () => {
    let adv = await load(ctx);
    const user = await currentUser();
    if (user) await markSeen(adv, user.id); // a no-op for non-members
    // Polling clients drive the answer timer: once it runs out, discovery starts by itself.
    if (await maybeAutoStart(adv)) adv = (await byCode(adv.code))!;
    return viewState(adv, user);
  });

// Discovery runs in after() and may call Claude + OpenStreetMap; give it room on serverless.
export const maxDuration = 60;

const pick = <T extends string>(xs: unknown, allowed: readonly T[]) =>
  Array.isArray(xs) ? (xs.filter((x) => allowed.includes(x as T)) as T[]) : [];

const validPoint = (v: unknown): v is { lat: number; lng: number } => {
  const p = v as { lat?: unknown; lng?: unknown } | null;
  return !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat as number) <= 90 && Math.abs(p.lng as number) <= 180;
};

function cleanPrefs(p: Partial<Prefs>): Prefs {
  return {
    interests: pick(p.interests, CATEGORIES.map((c) => c.id) as CategoryId[]),
    budget: [1, 2, 3, 4].includes(Number(p.budget)) ? (Number(p.budget) as Prefs["budget"]) : undefined,
    distanceKm: [1, 3, 5, 10].includes(Number(p.distanceKm)) ? Number(p.distanceKm) : undefined,
    atmosphere: pick(p.atmosphere, ATMOSPHERES.map((a) => a.id)),
    when: typeof p.when === "string" ? p.when.slice(0, 20) : undefined,
    constraints: pick(p.constraints, CONSTRAINTS.map((c) => c.id)),
    notes: typeof p.notes === "string" ? p.notes.slice(0, 300) : undefined,
    priorities: [...new Set(pick(p.priorities, ["place", "mood", "near", "open"] as const))].slice(0, 2),
    from: validPoint(p.from) ? roundPoint(p.from) : undefined,
  };
}

type Body = { action: string; name?: string; prefs?: Partial<Prefs>; done?: boolean; placeId?: string; value?: number; amount?: number; note?: string; id?: number; text?: string; emoji?: string; minutes?: number; extend?: boolean; went?: boolean; rating?: number | null };

export const POST = (req: Request, ctx: Ctx) =>
  handle(async () => {
    const adv = await load(ctx);
    const b = (await req.json()) as Body;
    if (b.action === "join") {
      if (!b.name?.trim() && !(await currentUser())?.name) throw new Error("Pick a nickname so the group knows it's you.");
      const user = await ensureUser(b.name);
      await join(adv, user);
      return viewState((await byCode(adv.code))!, user);
    }
    const user = await currentUser();
    if (!user || !(await isMember(adv, user.id))) throw new Error("Join this adventure first.");
    await markSeen(adv, user.id);
    switch (b.action) {
      case "prefs": await savePrefs(adv, user, cleanPrefs(b.prefs ?? {}), !!b.done); break;
      case "start": await startDiscovery(adv, user); break;
      case "timer": await setAnswerTimer(adv, user, Number(b.minutes), !!b.extend); break;
      case "vote": await vote(adv, user, String(b.placeId), Number(b.value)); break;
      case "undo": await undoVote(adv, user); break;
      case "close": await closeVoting(adv, user); break;
      case "decide": await hostDecide(adv, user, String(b.placeId)); break;
      case "visit": await recordVisit(adv, user, !!b.went, b.rating == null ? null : Number(b.rating)); break;
      case "expense": await addExpense(adv, user, Number(b.amount), String(b.note ?? "")); break;
      case "unexpense": await removeExpense(adv, user, Number(b.id)); break;
      case "message": await limit(`msg:${user.id}`, 30, MINUTE); await sendMessage(adv, user, String(b.text ?? "")); break;
      case "react": await toggleReaction(adv, user, Number(b.id), String(b.emoji ?? "")); break;
      case "pin": {
        const place = await getPlace(String(b.placeId));
        if (!place) throw new Error("We couldn't find that place.");
        await pinPlace(adv, user, place);
        break;
      }
      default: throw new Error("Unknown action.");
    }
    return viewState((await byCode(adv.code))!, user);
  });
