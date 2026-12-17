"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Crown, LoaderCircle, MessagesSquare } from "lucide-react";
import { Avatar } from "./Avatar";
import { ChatThread } from "./GroupTools";
import { useT } from "./Lang";
import { api, timeAgo, useAdventure } from "@/lib/client";

type Group = { code: string; name: string; members: number; createdAt: number; lastMessage: { text: string; at: number; name: string } | null };

/** Every group you're in, most recent activity (a message, or being created) first, with the selected group's chat beside it. */
export function GroupInbox() {
  const t = useT();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    const load = () =>
      api<{ adventures: Group[] }>("/api/adventures")
        .then((r) => setGroups(r.adventures.sort((a, b) => active(b) - active(a))))
        .catch(() => setGroups((g) => g ?? []));
    load();
    const id = setInterval(() => document.visibilityState === "visible" && load(), 6000);
    return () => clearInterval(id);
  }, []);

  const selected = code ?? groups?.[0]?.code ?? null;

  return (
    <section aria-labelledby="inbox-h" className="panel flex h-full flex-col p-4 sm:p-5">
      <h2 id="inbox-h" className="display flex items-center gap-2 text-[26px] font-semibold text-pine">
        <MessagesSquare className="h-6 w-6 text-forest" aria-hidden="true" /> {t("Group chats")}
      </h2>
      {!groups ? (
        <div className="grid flex-1 place-items-center py-16"><LoaderCircle className="h-6 w-6 animate-spin text-forest" aria-label={t("Loading")} /></div>
      ) : groups.length === 0 ? (
        <div className="mt-3 rounded-[20px] bg-sky/70 p-6 text-center">
          <p className="text-[15px] text-ink-soft">{t("Start or join a group and your chats show up here.")}</p>
          <Link href="/adventures/new" className="btn btn-primary mt-4">{t("Start a group adventure")}</Link>
        </div>
      ) : (
        <>
          {/* Which group's chat: newest conversation first. */}
          <ul className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1" aria-label={t("Your groups")}>
            {groups.map((g) => {
              const on = g.code === selected;
              return (
                <li key={g.code} className="shrink-0">
                  <button
                    onClick={() => setCode(g.code)}
                    aria-pressed={on}
                    className={`flex max-w-56 items-center gap-2 rounded-full py-1.5 ps-1.5 pe-3.5 text-start transition-colors ${on ? "bg-pine text-sheet" : "bg-sand text-pine hover:bg-sky"}`}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] font-bold text-pine" style={{ background: `hsl(${hue(g.code)} 70% 86%)` }} aria-hidden="true">
                      {g.name.trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span dir="auto" className="block truncate text-[13.5px] font-bold leading-tight">{g.name}</span>
                      <span className={`block truncate text-[11.5px] leading-tight ${on ? "text-sheet/70" : "text-ink-soft"}`}>
                        {g.lastMessage ? timeAgo(g.lastMessage.at, t.lang) : t("No messages yet")}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {selected && <Thread key={selected} code={selected} />}
        </>
      )}
    </section>
  );
}

function Thread({ code }: { code: string }) {
  const t = useT();
  const { data: d, act } = useAdventure(code, 3000);
  if (!d) return <div className="mt-3 grid min-h-72 place-items-center rounded-[20px] bg-sky/70"><LoaderCircle className="h-5 w-5 animate-spin text-forest" aria-label={t("Loading")} /></div>;
  const online = d.members.filter((m) => m.online).length;
  return (
    <div className="mt-3 grid min-h-0 flex-1 gap-3 sm:grid-cols-[11.5rem_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <p className="text-[13px] font-semibold text-ink-soft">{t("{a} of {b} online", { a: online, b: d.members.length })}</p>
          <Link href={`/a/${code}`} className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-forest-deep hover:underline">
            {t("Open group")} <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-1.5 flex gap-1 overflow-x-auto pb-1 sm:max-h-[23rem] sm:flex-col sm:overflow-y-auto sm:pb-0" aria-label={t("Group members")}>
          {/* Online first, then whoever was here most recently. */}
          {[...d.members].sort((a, b) => Number(b.online) - Number(a.online) || (b.lastSeen ?? 0) - (a.lastSeen ?? 0)).map((m) => (
            <li key={m.id} className="flex w-40 shrink-0 items-center gap-2.5 rounded-[14px] p-2 hover:bg-sand sm:w-auto">
              <span className="relative shrink-0">
                <Avatar p={m} size={40} ring={false} />
                <span className={`absolute bottom-0 end-0 h-3 w-3 rounded-full border-2 border-sheet ${m.online ? "bg-go" : "bg-line"}`} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 text-[14px] font-bold text-pine">
                  <span dir="auto" className="truncate">{m.isMe ? t("You") : m.name || t("Guest")}</span>
                  {m.isHost && <Crown className="h-3.5 w-3.5 shrink-0 text-terracotta-deep" aria-label={t("host")} />}
                </span>
                <span className={`block truncate text-[12px] ${m.online ? "font-semibold text-go" : "text-ink-soft"}`}>
                  {m.online ? t("Online") : m.lastSeen ? timeAgo(m.lastSeen, t.lang) : t("Not here yet")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ChatThread d={d} act={act} className="h-[24rem]" />
    </div>
  );
}

// A brand-new group counts as active, so it leads the list instead of hiding at the end.
const active = (g: Group) => Math.max(g.lastMessage?.at ?? 0, g.createdAt ?? 0);
export const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
