import { handle } from "@/lib/http";
import { geocode } from "@/lib/osm";
import { getLang } from "@/lib/lang";
import { clientIp, limit, MINUTE } from "@/lib/limit";

export const GET = (req: Request) =>
  handle(async () => {
    const q = new URL(req.url).searchParams.get("q")?.trim();
    if (!q) return { results: [] };
    await limit(`geocode:${await clientIp()}`, 30, MINUTE);
    return { results: await geocode(q, await getLang()) };
  });
