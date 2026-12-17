"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCheck, LoaderCircle, MessageCircle, Plus, Send, Smile, SmilePlus, Wallet, X } from "lucide-react";
import { Avatar } from "./Avatar";
import { useT } from "./Lang";
import { fmtNum, localeOf } from "@/lib/i18n";
import { timeAgo } from "@/lib/client";
import type { AdventureView } from "@/lib/adventure";

// Keep in step with REACTIONS in lib/adventure.ts (the server refuses others).
const REACTIONS = ["👍", "❤️", "😂", "😮", "🎉", "🙏"];
const EMOJI = ["😀", "😂", "🥹", "😍", "😎", "🤔", "😅", "😴", "🥳", "😋", "🙌", "👏", "👍", "👋", "🙏", "💪", "❤️", "🔥", "✨", "🎉", "☕", "🍕", "🍔", "🍦", "🌳", "🎲", "🎬", "📍", "🚗", "🕒", "✅", "❌"];

type Act = (action: string, payload?: Record<string, unknown>) => Promise<unknown>;

/** Persian and Arabic digits to ASCII, separators dropped: "۱۲۰٬۰۰۰" → 120000. */
const toAmount = (s: string) =>
  Number(s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[\s,٬.]/g, ""));

function Costs({ d, act }: { d: AdventureView; act: Act }) {
  const t = useT();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const c = d.costs!;
  const who = (id: string) => d.members.find((m) => m.id === id);
  const label = (id: string) => (who(id)?.isMe ? t("You") : who(id)?.name || t("Guest"));
  const money = (n: number) => t("{n} toman", { n: fmtNum(n, t.lang) });
  const meHost = d.isHost;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = toAmount(amount);
    if (!Number.isInteger(n) || n <= 0) return setErr(t("Enter an amount in tomans, more than zero."));
    setBusy(true);
    try {
      await act("expense", { amount: n, note });
      setAmount("");
      setNote("");
      setErr("");
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="cost-h" className="panel p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="cost-h" className="flex items-center gap-2 text-[16px] font-bold text-pine"><Wallet className="h-4.5 w-4.5" aria-hidden="true" /> {t("Shared costs")}</h2>
        <span className="text-[14px] font-semibold tabular text-pine">{money(c.total)}</span>
      </div>

      <form onSubmit={add} className="mt-3 grid gap-2 sm:grid-cols-[8.5rem_1fr_auto]">
        <label className="sr-only" htmlFor="cost-amount">{t("Amount you paid, in tomans")}</label>
        <input id="cost-amount" className="field tabular" inputMode="numeric" dir="ltr" value={amount} onChange={(e) => { setAmount(e.target.value); setErr(""); }} placeholder={t("Amount")} aria-invalid={!!err} aria-describedby={err ? "cost-err" : undefined} />
        <label className="sr-only" htmlFor="cost-note">{t("What it was for")}</label>
        <input id="cost-note" className="field" value={note} maxLength={60} onChange={(e) => setNote(e.target.value)} placeholder={t("What for?")} />
        <button className="btn btn-primary" disabled={busy}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />} {t("I paid")}
        </button>
      </form>
      {err && <p id="cost-err" role="alert" className="mt-1.5 text-[13.5px] text-terracotta-deep">{err}</p>}

      {c.expenses.length === 0 ? (
        <p className="meta mt-3">{t("Add what you paid and Kojo splits it equally between everyone in the group.")}</p>
      ) : (
        <>
          <ul className="mt-3 divide-y divide-line">
            {c.expenses.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2">
                {who(e.payer) && <Avatar p={who(e.payer)!} size={28} ring={false} />}
                <span className="min-w-0 flex-1 text-[14.5px]">
                  <span className="font-semibold text-ink">{label(e.payer)}</span>
                  {e.note && <span className="text-ink-soft"> · <bdi>{e.note}</bdi></span>}
                </span>
                <span className="text-[14px] font-semibold tabular text-pine">{money(e.amount)}</span>
                {(who(e.payer)?.isMe || meHost) && (
                  <button className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-sand hover:text-terracotta-deep" onClick={() => act("unexpense", { id: e.id }).catch((x) => setErr((x as Error).message))} aria-label={t("Remove {what}", { what: e.note || money(e.amount) })}>
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-[18px] bg-sand/70 p-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <h3 className="text-[12px] font-bold uppercase tracking-[0.08em] text-ink-soft">{t("Settle up")}</h3>
              <span className="rounded-full bg-white px-2.5 py-1 text-[12.5px] font-semibold tabular text-pine">{t("{n} each", { n: money(Math.floor(c.total / d.members.length)) })}</span>
            </div>
            {c.transfers.length === 0 ? (
              <p className="mt-2.5 flex items-center gap-2 rounded-[14px] bg-white px-3 py-3 text-[14.5px] font-semibold text-go"><CheckCheck className="h-4.5 w-4.5" aria-hidden="true" /> {t("Everyone is square.")}</p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {c.transfers.map((tr) => {
                  const from = who(tr.from), to = who(tr.to);
                  const toMe = !!to?.isMe, fromMe = !!from?.isMe;
                  const line = toMe ? t("{a} owes you", { a: label(tr.from) }) : fromMe ? t("You owe {b}", { b: label(tr.to) }) : t("{a} pays {b}", { a: label(tr.from), b: label(tr.to) });
                  return (
                    <li key={tr.from + tr.to} className={`flex items-center gap-3 rounded-[14px] bg-white px-3 py-2.5 ${fromMe ? "ring-1 ring-forest/35" : ""}`}>
                      <span className="flex shrink-0 items-center" aria-hidden="true">
                        {from && <Avatar p={from} size={30} ring={false} />}
                        <span className="z-10 -mx-1.5 grid h-5 w-5 place-items-center rounded-full bg-forest text-white ring-2 ring-white"><ArrowRight className="h-3 w-3 rtl:-scale-x-100" /></span>
                        {to && <Avatar p={to} size={30} ring={false} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold text-pine">{line}</span>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[13.5px] font-bold tabular ${fromMe ? "bg-forest text-white" : toMe ? "bg-go/12 text-go" : "bg-sand text-pine"}`}>{money(tr.amount)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/** Messages and the input, without a frame, so the dashboard inbox can reuse it. */
export function ChatThread({ d, act, className = "" }: { d: AdventureView; act: Act; className?: string }) {
  const t = useT();
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [picker, setPicker] = useState(false);
  const [reactFor, setReactFor] = useState<number | null>(null);
  const meId = d.members.find((m) => m.isMe)?.id;

  // One popover at a time; a click elsewhere or Escape closes it.
  useEffect(() => {
    if (!picker && reactFor === null) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest("[data-pop]")) { setPicker(false); setReactFor(null); }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [picker, reactFor]);

  const react = (id: number, emoji: string) => {
    setReactFor(null);
    act("react", { id, emoji }).catch((x) => setErr((x as Error).message));
  };

  function insert(emoji: string) {
    const el = input.current;
    const at = el?.selectionStart ?? text.length;
    const next = (text.slice(0, at) + emoji + text.slice(el?.selectionEnd ?? at)).slice(0, 500);
    setText(next);
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + emoji.length, at + emoji.length); });
  }
  const last = d.messages.at(-1)?.id;
  const who = (id: string) => d.members.find((m) => m.id === id);
  const time = (ts: number) => new Date(ts).toLocaleTimeString(localeOf(t.lang), { hour: "2-digit", minute: "2-digit" });

  // Follow new messages, unless the reader has scrolled up to read older ones.
  const pinned = useRef(true);
  useEffect(() => {
    const el = list.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [last, d.code]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try {
      pinned.current = true;
      await act("message", { text });
      setText("");
      setErr("");
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`flex min-h-0 flex-col rounded-[20px] bg-sky/70 p-3 ${className}`}>
      <ol
        ref={list}
        aria-live="polite"
        aria-label={t("Messages")}
        onScroll={(e) => { const el = e.currentTarget; pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}
        className="min-h-40 flex-1 space-y-2 overflow-y-auto overflow-x-hidden overscroll-contain px-1 py-1"
      >
        {d.messages.length === 0 && <li className="meta grid h-full min-h-32 place-items-center text-center">{t("No messages yet. Say hi to the group.")}</li>}
        {d.messages.map((m, i) => {
          const p = who(m.userId);
          const mine = !!p?.isMe;
          const firstOfRun = d.messages[i - 1]?.userId !== m.userId;
          return (
            <li key={m.id} className={`group flex items-end gap-2 ${mine ? "flex-row-reverse" : ""} ${firstOfRun && i ? "pt-1.5" : ""}`}>
              {!mine && (firstOfRun && p ? <Avatar p={p} size={26} ring={false} /> : <span className="w-[26px] shrink-0" />)}
              <div className={`flex max-w-[78%] flex-col ${mine ? "items-end" : "items-start"}`}>
                <div className={`rounded-[16px] px-3 py-2 shadow-[0_1px_2px_rgb(20_24_34/0.06)] ${mine ? "rounded-ee-[5px] bg-[#d6e6f8] text-pine" : "rounded-es-[5px] bg-sheet text-ink"}`}>
                  {!mine && firstOfRun && <p className="text-[12px] font-semibold text-forest-deep">{p?.name || t("Guest")}</p>}
                  <p dir="auto" className="whitespace-pre-wrap break-words text-[14px] leading-snug">{m.text}</p>
                </div>
                {m.reactions.length > 0 && (
                  <div className="-mt-1.5 flex flex-wrap gap-1 px-1.5">
                    {m.reactions.map((r) => {
                      const on = !!meId && r.users.includes(meId);
                      const names = r.users.map((u) => (u === meId ? t("You") : who(u)?.name || t("Guest"))).join(t.lang === "fa" ? "، " : ", ");
                      return (
                        <button key={r.emoji} type="button" onClick={() => react(m.id, r.emoji)} aria-pressed={on} title={names}
                          aria-label={t("{emoji} from {names}", { emoji: r.emoji, names })}
                          className={`flex h-6 items-center gap-1 rounded-full px-1.5 text-[12px] font-semibold tabular shadow-[0_1px_2px_rgb(20_24_34/0.1)] transition-transform active:scale-90 ${on ? "bg-forest/15 text-forest-deep ring-1 ring-forest/40" : "bg-sheet text-ink-soft"}`}>
                          <span className="text-[13px] leading-none">{r.emoji}</span>{r.users.length > 1 && fmtNum(r.users.length, t.lang)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="relative mb-1 flex shrink-0 flex-col items-center gap-0.5" data-pop>
                <button type="button" onClick={() => setReactFor(reactFor === m.id ? null : m.id)} aria-label={t("React to this message")} aria-expanded={reactFor === m.id}
                  className="grid h-7 w-7 place-items-center rounded-full text-ink-soft opacity-0 transition-opacity hover:bg-sheet hover:text-forest focus-visible:opacity-100 group-hover:opacity-100 aria-expanded:opacity-100 [@media(hover:none)]:opacity-60">
                  <SmilePlus className="h-4 w-4" aria-hidden="true" />
                </button>
                {reactFor === m.id && (
                  <div role="menu" aria-label={t("Reactions")} className={`absolute z-20 flex gap-0.5 rounded-full bg-sheet p-1 shadow-[0_8px_24px_-6px_rgb(20_24_34/0.25)] ${i < 2 ? "top-full mt-1" : "bottom-full mb-1"} ${mine ? "start-0" : "end-0"}`}>
                    {REACTIONS.map((e) => (
                      <button key={e} type="button" role="menuitem" onClick={() => react(m.id, e)} className="grid h-8 w-8 place-items-center rounded-full text-[18px] transition-transform hover:scale-125 hover:bg-sand focus-visible:bg-sand">{e}</button>
                    ))}
                  </div>
                )}
                <span className="flex items-center gap-0.5 text-[11px] text-ink-soft tabular" title={timeAgo(m.createdAt, t.lang)}>
                  {mine && <CheckCheck className="h-3.5 w-3.5 text-[#4f8fd6]" aria-hidden="true" />}
                  {time(m.createdAt)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <form onSubmit={send} className="relative mt-2 flex items-center gap-1 rounded-full bg-sheet p-1.5 shadow-[0_1px_3px_rgb(20_24_34/0.08)]">
        <div data-pop className="contents">
          <button type="button" onClick={() => setPicker((v) => !v)} aria-label={t("Add an emoji")} aria-expanded={picker}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-sand hover:text-forest aria-expanded:bg-sand aria-expanded:text-forest">
            <Smile className="h-5 w-5" aria-hidden="true" />
          </button>
          {picker && (
            <div role="dialog" aria-label={t("Emoji")} className="absolute bottom-full start-0 z-20 mb-2 grid w-[17.5rem] grid-cols-8 gap-0.5 rounded-[18px] bg-sheet p-2 shadow-[0_12px_32px_-8px_rgb(20_24_34/0.3)]">
              {EMOJI.map((e) => (
                <button key={e} type="button" onClick={() => insert(e)} className="grid h-8 w-8 place-items-center rounded-lg text-[19px] transition-transform hover:scale-125 hover:bg-sand focus-visible:bg-sand" aria-label={e}>{e}</button>
              ))}
            </div>
          )}
        </div>
        <label htmlFor={`chat-in-${d.code}`} className="sr-only">{t("Message the group")}</label>
        <input ref={input} id={`chat-in-${d.code}`} dir="auto" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder={t("Message the group…")} className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-ink-soft" />
        <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-white shadow-[0_6px_16px_-6px_rgb(242_101_63/0.7)] transition-transform active:scale-95 disabled:opacity-50" disabled={busy || !text.trim()} aria-label={t("Send")}>
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />}
        </button>
      </form>
      {err && <p role="alert" className="mt-1.5 text-[13.5px] text-terracotta-deep">{err}</p>}
    </div>
  );
}

function Chat({ d, act }: { d: AdventureView; act: Act }) {
  const t = useT();
  return (
    <section aria-labelledby="chat-h" className="panel flex flex-col p-5">
      <h2 id="chat-h" className="mb-3 flex items-center gap-2 text-[16px] font-bold text-pine"><MessageCircle className="h-4.5 w-4.5" aria-hidden="true" /> {t("Group chat")}</h2>
      <ChatThread d={d} act={act} className="max-h-[26rem]" />
    </section>
  );
}

/** Shared costs and chat for members of a group. */
export function GroupTools({ d, act }: { d: AdventureView; act: Act }) {
  if (!d.isMember || !d.costs) return null;
  return (
    <>
      <Costs d={d} act={act} />
      <Chat d={d} act={act} />
    </>
  );
}
