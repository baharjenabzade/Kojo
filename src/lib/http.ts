/** Run a handler and turn thrown errors into a 400 with a readable message. */
export async function handle<T>(fn: () => Promise<T> | T) {
  try {
    const out = await fn();
    return out instanceof Response ? out : Response.json(out);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Something went wrong.";
    return Response.json({ error: message }, { status: 400 });
  }
}

export const num = (v: string | null, d: number) => (v != null && v !== "" && Number.isFinite(+v) ? +v : d);
