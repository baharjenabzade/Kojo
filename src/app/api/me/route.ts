import { handle } from "@/lib/http";
import { currentUser, ensureUser } from "@/lib/session";

export const GET = () => handle(async () => ({ user: await currentUser() }));

export const POST = (req: Request) =>
  handle(async () => {
    const { name } = (await req.json()) as { name?: string };
    if (!name?.trim()) throw new Error("Please enter a nickname.");
    return { user: await ensureUser(name) };
  });
