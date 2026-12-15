import { cookies } from "next/headers";
import { DEFAULT_LANG, isLang, LANG_COOKIE, makeT, type Lang } from "./i18n";

/** The reader's language from their cookie (server only). */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : DEFAULT_LANG;
}

export async function getT() {
  const lang = await getLang();
  return Object.assign(makeT(lang), { lang });
}
