import { signIn, signOut, signUp } from "@/lib/auth";
import { handle } from "@/lib/http";

type Body = { action?: string; email?: string; password?: string; name?: string };

export const POST = (req: Request) =>
  handle(async () => {
    const b = (await req.json()) as Body;
    switch (b.action) {
      case "signup": return { user: await signUp(b.email, b.password, b.name) };
      case "signin": return { user: await signIn(b.email, b.password) };
      case "signout": await signOut(); return { user: null };
      default: throw new Error("Unknown action.");
    }
  });
