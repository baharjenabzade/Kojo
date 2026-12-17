"use client";
import { SlimFooter } from "./Footer";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, Bookmark, Compass, LayoutDashboard, Map, Search } from "lucide-react";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";
import { LangToggle, useT } from "./Lang";
import MeniscusTabBar from "./ui/meniscus-liquid-tab-bar";

// `also` lists the deeper pages that belong to a tab: a place opens from Explore, a group from Adventures.
const LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, accent: "#f2653f", also: [] },
  { href: "/explore", label: "Explore", icon: Map, accent: "#f2653f", also: ["/place"] },
  { href: "/adventures", label: "Adventures", icon: Compass, accent: "#f2653f", also: ["/a", "/join"] },
  { href: "/saved", label: "Saved", icon: Bookmark, accent: "#f2653f", also: [] },
  { href: "/activity", label: "Activity", icon: Bell, accent: "#f2653f", also: [] },
];

type Me = { id: string; name: string; hue: number; email?: string | null } | null;

function ProfileMenu({ me, onSaved }: { me: Me; onSaved: (m: Me) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(me?.name ?? "");
  const [err, setErr] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setName(me?.name ?? ""), [me]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/me", { method: "POST", body: JSON.stringify({ name }) });
    const j = await res.json();
    if (!res.ok) return setErr(j.error);
    setErr("");
    onSaved(j.user);
    setOpen(false);
  }
  return (
    <div ref={ref} className="relative">
      <button
        className="grid h-11 w-11 place-items-center rounded-full"
        aria-label={t("Your profile")}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar p={me ?? { name: "?", hue: 150 }} size={38} ring={false} />
      </button>
      {open && (
        <form onSubmit={save} className="absolute end-0 top-13 z-[1100] w-72 rounded-[20px] border border-line bg-sheet p-4 shadow-[var(--shadow-float)]">
          <label htmlFor="nick" className="label">{t("Your nickname")}</label>
          <input id="nick" className="field" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder={t("e.g. Sara")} aria-invalid={!!err} aria-describedby={err ? "nick-err" : undefined} />
          {err && <p id="nick-err" role="alert" className="mt-1 text-[13px] text-terracotta-deep">{err}</p>}
          <button className="btn btn-primary mt-3 w-full">{t("Save")}</button>
          <div className="mt-4 border-t border-line pt-3">
            {me?.email ? (
              <>
                <p className="meta">{t("Signed in as")} <bdi className="font-semibold text-pine">{me.email}</bdi></p>
                <button
                  type="button"
                  className="btn btn-ghost mt-2 w-full"
                  onClick={async () => { await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "signout" }) }); location.assign("/"); }}
                >
                  {t("Sign out")}
                </button>
              </>
            ) : (
              <>
                <p className="meta">{t("You're a guest on this device. Make an account to keep your groups and taste everywhere.")}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link href="/login" className="btn btn-ghost" onClick={() => setOpen(false)}>{t("Sign in")}</Link>
                  <Link href="/login?mode=signup" className="btn btn-pine" onClick={() => setOpen(false)}>{t("Create account")}</Link>
                </div>
              </>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

export function Nav() {
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me>(null);
  const [unread, setUnread] = useState(0);
  const [q, setQ] = useState("");
  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then((j) => setMe(j.user));
    fetch("/api/activity").then((r) => r.json()).then((j) => {
      const seen = Number(localStorage.getItem("kojo_seen") || 0);
      setUnread((j.events ?? []).filter((e: { created_at: number }) => e.created_at > seen).length);
    });
  }, [path]);
  const under = (href: string) => path === href || path.startsWith(href + "/");
  const pathIdx = Math.max(0, LINKS.findIndex((l) => [l.href, ...l.also].some(under)));
  // Local index so the bead moves on tap, before the next page has loaded.
  const [idx, setIdx] = useState(pathIdx);
  const tabs = t.lang === "fa" ? [...LINKS].reverse() : LINKS;
  useEffect(() => setIdx(pathIdx), [pathIdx]);
  useEffect(() => LINKS.forEach((l) => router.prefetch(l.href)), [router]);
  return (
    <>
      <header className="mx-auto flex max-w-[1360px] items-center gap-3 px-4 pt-4 sm:px-6">
        <div className="flex h-14 items-center rounded-[18px] bg-sheet px-4 shadow-[var(--shadow-soft)]">
          <Logo href="/" />
        </div>
        <div className="ms-auto flex h-14 items-center gap-1 rounded-[18px] bg-sheet ps-2 pe-1.5 shadow-[var(--shadow-soft)]">
          <form
            role="search"
            className="hidden items-center lg:flex"
            onSubmit={(e) => {
              e.preventDefault();
              router.push(`/explore${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
            }}
          >
            <label htmlFor="nav-q" className="sr-only">{t("Search a neighbourhood or place")}</label>
            <div className="flex h-10 items-center gap-2 rounded-xl bg-paper px-3">
              <Search className="h-4 w-4 text-ink-soft" aria-hidden="true" />
              <input id="nav-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search an area…")} className="w-36 bg-transparent text-[14.5px] outline-none placeholder:text-ink-soft xl:w-44" />
            </div>
          </form>
          <Link href="/explore" className="grid h-11 w-11 place-items-center rounded-xl text-pine hover:bg-sand/60 lg:hidden" aria-label={t("Search places")}>
            <Search className="h-5 w-5" aria-hidden="true" />
          </Link>
          <LangToggle short className="h-11 min-h-0 px-2.5 text-[14px]" />
          <Link href="/activity" className="relative grid h-11 w-11 place-items-center rounded-xl text-pine hover:bg-sand/60" aria-label={unread ? t("Notifications, {n} new", { n: unread }) : t("Notifications")}>
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unread > 0 && <span className="absolute end-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-sheet bg-terracotta" aria-hidden="true" />}
          </Link>
          <ProfileMenu me={me} onSaved={setMe} />
        </div>
      </header>
      {/* One liquid tab bar at the bottom on every screen size; the bead rises above its top edge. */}
      {/* The bar's geometry only works left to right, so it always lays out LTR; Farsi gets the tabs in reverse so Home still sits on the right. */}
      <nav dir="ltr" aria-label={t("Main")} className="pointer-events-none fixed inset-x-0 bottom-0 z-[1000] flex justify-center px-3" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <MeniscusTabBar
          className="pointer-events-auto"
          ariaLabel={t("Main")}
          height={70}
          value={tabs.indexOf(LINKS[idx])}
          onChange={(i) => {
            const link = tabs[i];
            setIdx(LINKS.indexOf(link));
            if (link.href !== path) router.push(link.href);
          }}
          items={tabs.map(({ label, icon: I, accent }) => ({ label: t(label), accent, icon: <I width={24} height={24} strokeWidth={1.8} /> }))}
        />
      </nav>
    </>
  );
}

/** The large rounded sheet every app page sits on, from the dashboard reference. */
export function AppShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  const t = useT();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-[2000] focus:rounded-lg focus:bg-sheet focus:px-3 focus:py-2">{t("Skip to content")}</a>
      <Nav />
      <main id="main" className={`mx-auto px-3 pb-32 pt-4 sm:px-6 ${wide ? "max-w-[1360px]" : "max-w-[1180px]"}`}>{children}<SlimFooter /></main>
    </>
  );
}
