import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const run = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

/** "scrypt$<salt hex>$<hash hex>". scrypt's defaults (N=16384, r=8) make each guess slow. */
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${(await run(pw, salt, 64)).toString("hex")}`;
}

export async function verifyPassword(pw: string, stored: string | null | undefined) {
  const [kind, salt, hash] = (stored ?? "").split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "hex");
  return timingSafeEqual(await run(pw, Buffer.from(salt, "hex"), want.length), want);
}
