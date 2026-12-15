import { handle } from "@/lib/http";
import { geocode } from "@/lib/osm";
import { getLang } from "@/lib/lang";

export const GET = (req: Request) =>
  handle(async () => {
    const q = new URL(req.url).searchParams.get("q")?.trim();
    if (!q) return { results: [] };
    return { results: await geocode(q, await getLang()) };
  });
