import { translate } from "./i18n";
import { getLang } from "./lang";

/** Run a handler and turn thrown errors into a 400 with a readable message in the reader's language. */
export async function handle<T>(fn: () => Promise<T> | T, init?: ResponseInit) {
  try {
    const out = await fn();
    return out instanceof Response ? out : Response.json(out, init);
  } catch (e) {
    // Only our own plain Errors carry messages meant for people; library, database and runtime errors stay in the logs.
    const ours = e instanceof Error && e.constructor === Error;
    if (!ours) console.error("[kojo]", e);
    const message = ours ? e.message : "Something went wrong.";
    return Response.json({ error: translate(await getLang(), message) }, { status: 400 });
  }
}

export const num = (v: string | null, d: number) => (v != null && v !== "" && Number.isFinite(+v) ? +v : d);
