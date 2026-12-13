import { handle } from "@/lib/http";
import { geocode } from "@/lib/osm";

export const GET = (req: Request) =>
  handle(async () => {
    const q = new URL(req.url).searchParams.get("q")?.trim();
    if (!q) return { results: [] };
    return { results: await geocode(q) };
  });
