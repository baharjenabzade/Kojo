import { handle } from "@/lib/http";
import { clientIp, limit, MINUTE } from "@/lib/limit";
import { getPlace } from "@/lib/osm";

export const GET = (_req: Request, ctx: { params: Promise<{ type: string; id: string }> }) =>
  handle(async () => {
    const { type, id } = await ctx.params;
    await limit(`place:${await clientIp()}`, 120, MINUTE);
    const place = await getPlace(`${type}/${id}`);
    if (!place) throw new Error("We couldn't find that place on OpenStreetMap.");
    return { place };
  }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" } });
