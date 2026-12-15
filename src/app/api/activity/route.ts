import { activityFor } from "@/lib/adventure";
import { handle } from "@/lib/http";
import { currentUser } from "@/lib/session";

export const GET = () =>
  handle(async () => {
    const user = await currentUser();
    return { events: user ? await activityFor(user.id, 40) : [] };
  });
