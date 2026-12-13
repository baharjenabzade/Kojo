import { handle } from "@/lib/http";
import { getPlace } from "@/lib/osm";

export const GET = (_req: Request, ctx: { params: Promise<{ type: string; id: string }> }) =>
  handle(async () => {
    const { type, id } = await ctx.params;
    const place = await getPlace(`${type}/${id}`);
    if (!place) throw new Error("We couldn't find that place on OpenStreetMap.");
    return { place };
  });
