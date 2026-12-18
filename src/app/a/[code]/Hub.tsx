"use client";
import { CodeRevealButton } from "@/components/ui/code-reveal-button";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, Check, CircleDashed, Copy, Crown, LoaderCircle, MapPin, Send, Share2, Sparkles, Timer, Users } from "lucide-react";
import { Avatar, AvatarStack } from "@/components/Avatar";
import { CompassLoader } from "@/components/CompassLoader";
import { GroupTools } from "@/components/GroupTools";
import { PlaceArt } from "@/components/PlaceArt";
import { useLang, useT } from "@/components/Lang";
import { fmtNum, placeName } from "@/lib/i18n";
import { formatWhen, useAdventure } from "@/lib/client";
import type { AdventureView } from "@/lib/adventure";

function Header({ d }: { d: AdventureView }) {
  const t = useT();
  return (
    <div>
      <h1 className="display text-[clamp(2rem,4.5vw,3.2rem)] font-semibold leading-[1.02] text-pine">{d.name}</h1>
      <p className="meta mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14.5px]">
        <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" />{formatWhen(d.date, d.time, t.lang)}</span>
        <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden="true" />{t(d.city)}</span>
        {d.host && <span className="inline-flex items-center gap-1.5"><Crown className="h-4 w-4" aria-hidden="true" />{t("Hosted by {name}", { name: d.host.name || t("a guest") })}</span>}
      </p>
    </div>
  );
}

function JoinCard({ d, onJoin }: { d: AdventureView; onJoin: (name: string) => Promise<void> }) {
  const t = useT();
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (d.status === "done")
    return (
      <div className="mt-6 rounded-[var(--radius-panel)] bg-sage/60 p-6">
        <p className="text-[16px] font-semibold text-pine">{t("This group has already picked its place.")}</p>
        <Link href={`/a/${d.code}/results`} className="btn btn-primary mt-4">{t("See the result")}</Link>
      </div>
    );
  return (
    <form
      className="mt-6 max-w-md"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!name.trim()) return setErr(t("Pick a nickname so the group knows it's you."));
        setBusy(true);
        try {
          await onJoin(name);
        } catch (x) {
          setErr((x as Error).message);
          setBusy(false);
        }
      }}
    >
      <div className="mb-5 flex items-center gap-3">
        <AvatarStack people={d.members} max={5} size={36} />
        <span className="text-[14.5px] text-ink-soft">{t("{a} of {b} already in", { a: d.members.length, b: d.groupSize })}</span>
      </div>
      <label htmlFor="nick" className="label">{t("Your nickname")}</label>
      <input id="nick" className="field" value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} maxLength={24} placeholder={t("e.g. Ali")} autoComplete="nickname" aria-invalid={!!err} aria-describedby={err ? "nick-err" : undefined} autoFocus />
      {err && <p id="nick-err" role="alert" className="mt-1.5 text-[13.5px] text-terracotta-deep">{err}</p>}
      <button className="btn btn-primary mt-4 h-13 w-full text-[16px]" disabled={busy}>
        {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />} {t("Join the group")}
      </button>
      <p className="meta mt-3">{t("No account needed. Your answers and votes stay private.")}</p>
    </form>
  );
}

function Invite({ code, name, highlight }: { code: string; name: string; highlight: boolean }) {
  const t = useT();
  const [copied, setCopied] = useState("");
  const url = typeof window !== "undefined" ? `${location.origin}/a/${code}` : `/a/${code}`;
  const text = t("Join “{name}” on kojo and help pick where we go. Code: {code}", { name, code });
  const telegram = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied(""), 1800);
  };
  return (
    <section aria-labelledby="inv-h" className={`rounded-[var(--radius-panel)] p-5 ${highlight ? "bg-pine text-sheet" : "bg-sand/60"}`}>
      <h2 id="inv-h" className="text-[16px] font-bold">{highlight ? t("Your adventure is ready. Invite the group!") : t("Invite people")}</h2>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <CodeRevealButton
          code={code}
          frontText={t("Peel to see the code")}
          backText={t("Your join code")}
          copiedText={t("Code copied.")}
          onCopy={() => copy(code, "code")}
          aria-label={t("Join code {code}. Copy code", { code: code.split("").join(" ") })}
        />
        <div className="flex flex-wrap gap-2">
          <a className={`btn ${highlight ? "bg-[#2aabee] text-white hover:bg-[#229ed9]" : "btn-ghost"}`} href={telegram} target="_blank" rel="noopener noreferrer">
            <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" /> {t("Share on Telegram")}
          </a>
          <button className={`btn ${highlight ? "bg-sheet text-pine hover:bg-paper" : "btn-ghost"}`} onClick={() => copy(url, "link")}>
            {copied === "link" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />} {copied === "link" ? t("Link copied") : t("Copy link")}
          </button>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <button className={`btn ${highlight ? "border border-sheet/30 text-sheet hover:bg-sheet/10" : "btn-ghost"}`} onClick={() => navigator.share({ title: t("Join my kojo adventure"), text, url }).catch(() => {})}>
              <Share2 className="h-4 w-4" aria-hidden="true" /> {t("More…")}
            </button>
          )}
        </div>
      </div>
      <p role="status" className={`mt-2 text-[13px] ${highlight ? "text-sheet/75" : "text-ink-soft"}`}>{copied === "code" ? t("Code copied.") : t("Friends can open the link or enter the code at kojo › Join a group.")}</p>
    </section>
  );
}

function Members({ d }: { d: AdventureView }) {
  const t = useT();
  const voting = d.status === "voting" || d.status === "tiebreak";
  return (
    <ul className="divide-y divide-line">
      {d.members.map((m) => {
        const done = voting ? m.votesDone : m.prefsDone;
        return (
          <li key={m.id} className="flex items-center gap-3 py-2.5">
            <Avatar p={m} size={36} ring={false} />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">
              {m.name || t("Guest")} {m.isMe && <span className="font-normal text-ink-soft">{t("(you)")}</span>} {m.isHost && <Crown className="ms-0.5 inline h-3.5 w-3.5 text-terracotta-deep" aria-label={t("host")} />}
            </span>
            <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${done ? "text-go" : "text-ink-soft"}`}>
              {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <CircleDashed className="h-4 w-4" aria-hidden="true" />}
              {voting ? (done ? t("Voted") : t("Voting…")) : done ? t("Answered") : t("Not yet")}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The answer window: counts down from the first answer, then Kojo starts on its own. */
function AnswerTimer({ deadline, light }: { deadline: number | null; light?: boolean }) {
  const t = useT();
  const lang = useLang();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline == null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [deadline]);
  const tone = light ? "text-sheet/80" : "text-ink-soft";
  if (deadline == null)
    return <p className={`flex items-center gap-2 text-[14.5px] ${tone}`}><Timer className="h-4 w-4 shrink-0" aria-hidden="true" /> {t("A 10-minute answer timer starts when the first person answers, unless the host sets one.")}</p>;
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const clock = `${fmtNum(Math.floor(left / 60), lang)}:${fmtNum(left % 60, lang).padStart(2, fmtNum(0, lang))}`;
  return (
    <p className={`flex items-center gap-2 text-[14.5px] ${tone}`}>
      <Timer className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
      {left > 0 ? (
        <span role="timer" className="tabular">{t("Kojo suggests places in {time}, or as soon as everyone has answered.", { time: clock })}</span>
      ) : (
        <span>{t("Time's up. Kojo is gathering everyone's answers.")}</span>
      )}
    </p>
  );
}

export function Hub({ code }: { code: string }) {
  const t = useT();
  const { data: d, error, act } = useAdventure(code);
  const router = useRouter();
  const isNew = useSearchParams().get("new") === "1";
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (d?.isMember && d.status === "done") router.replace(`/a/${code}/results`);
  }, [d?.isMember, d?.status, code, router]);

  if (error && !d)
    return (
      <div className="sheet p-8">
        <h1 className="display text-[30px] font-semibold text-pine">{t("We couldn't open this adventure")}</h1>
        <p className="mt-2 text-ink-soft">{error}</p>
        <Link href="/join" className="btn btn-primary mt-5">{t("Enter a different code")}</Link>
      </div>
    );
  if (!d) return <div className="sheet grid min-h-80 place-items-center"><LoaderCircle className="h-6 w-6 animate-spin text-forest" aria-label={t("Loading")} /></div>;

  const run = async (label: string, action: string, payload?: Record<string, unknown>) => {
    setBusy(label);
    setErr("");
    try {
      await act(action, payload);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy("");
    }
  };

  if (!d.isMember)
    return (
      <div className="sheet p-5 sm:p-10">
        <Header d={d} />
        <JoinCard d={d} onJoin={async (name) => { await act("join", { name }); }} />
      </div>
    );

  const answered = d.members.filter((m) => m.prefsDone).length;
  const timeUp = d.answerDeadline != null && Date.now() >= d.answerDeadline;
  const voted = d.members.filter((m) => m.votesDone).length;

  return (
    <div className="sheet grid gap-6 p-5 sm:p-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <Header d={d} />

        {d.status === "generating" ? (
          <div className="rounded-[var(--radius-panel)] bg-sage/50 px-6 py-12"><CompassLoader /></div>
        ) : d.status === "voting" || d.status === "tiebreak" ? (
          <section className="rounded-[var(--radius-panel)] bg-pine p-6 text-sheet">
            <h2 className="display text-[28px] font-semibold">{d.status === "tiebreak" ? t("It's a tie! One quick tie-breaker.") : t("Voting is open")}</h2>
            <p className="mt-1 text-sheet/80"><span className="tabular font-bold text-sheet">{t("{a} of {b}", { a: voted, b: d.members.length })}</span> {t("have finished. Votes stay private until everyone's done.")}</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-pine-2"><div className="h-full rounded-full bg-peach transition-[width] duration-500" style={{ width: `${(voted / d.members.length) * 100}%` }} /></div>
            <div className="mt-5 flex flex-wrap gap-2">
              {d.members.find((m) => m.isMe)?.votesDone ? (
                <p className="flex items-center gap-2 text-[15px] font-semibold"><Check className="h-5 w-5 text-peach" aria-hidden="true" /> {t("Your votes are in.")}</p>
              ) : (
                <Link href={`/a/${code}/vote`} className="btn bg-sage text-pine hover:bg-sheet">{d.me?.votes.length ? t("Continue voting") : t("Start voting")}</Link>
              )}
              {d.isHost && (
                <button className="btn border border-sheet/30 text-sheet hover:bg-sheet/10" disabled={!!busy || voted === 0} onClick={() => run("close", "close")}>
                  {busy === "close" && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />} {t("Close voting now")}
                </button>
              )}
            </div>
          </section>
        ) : (
          <>
            {isNew && d.isHost && <Invite code={code} name={d.name} highlight />}
            <section className="rounded-[var(--radius-panel)] border border-line p-6">
              <h2 className="text-[18px] font-bold text-pine">{d.me?.prefsDone ? t("Your answers are in") : t("Tell Kojo what you're in the mood for")}</h2>
              <p className="mt-1 text-[15px] text-ink-soft">{d.me?.prefsDone ? t("You can change them until discovery starts.") : t("Seven quick questions, about a minute. Only Kojo sees your answers.")}</p>
              <Link href={`/a/${code}/quiz`} className={`btn mt-4 ${d.me?.prefsDone ? "btn-ghost" : "btn-primary"}`}>
                {d.me?.prefsDone ? t("Edit my answers") : t("Answer questions")}
              </Link>
            </section>
            {d.isHost && (
              <section className="rounded-[var(--radius-panel)] bg-sage/50 p-6">
                <h2 className="text-[18px] font-bold text-pine">{t("Ready when you are")}</h2>
                <p className="mt-1 text-[15px] text-ink-soft">
                  <span className="tabular font-semibold text-pine">{t("{a} of {b}", { a: answered, b: d.members.length })}</span> {t("answered")}{d.members.length < d.groupSize ? t(", {n} still to join", { n: d.groupSize - d.members.length }) : ""}. {t("Kojo waits for everyone's answers so every opinion counts.")}
                </p>
                {d.error && <p role="alert" className="mt-3 rounded-xl bg-peach/60 p-3 text-[14.5px] text-ink">{t("Last try didn't work: {msg}", { msg: t(d.error) })}</p>}
                <div className="mt-3"><AnswerTimer deadline={d.answerDeadline} /></div>
                {/* The host picks how long everyone gets, or adds time while it runs. */}
                <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t("Answer time")}>
                  <span className="text-[13.5px] font-semibold text-pine">{t("Answer time")}</span>
                  {[5, 10, 15, 30, 60].map((n) => (
                    <button key={n} type="button" className="rounded-full border border-line bg-sheet px-3 py-1 text-[13.5px] font-semibold text-ink hover:border-forest hover:text-forest disabled:opacity-50" disabled={!!busy} onClick={() => run(`timer${n}`, "timer", { minutes: n })}>
                      {t("{n} min", { n })}
                    </button>
                  ))}
                  {d.answerDeadline != null && (
                    <button type="button" className="rounded-full bg-forest px-3 py-1 text-[13.5px] font-semibold text-white hover:bg-forest-deep disabled:opacity-50" disabled={!!busy} onClick={() => run("extend", "timer", { minutes: 5, extend: true })}>
                      {t("+5 min")}
                    </button>
                  )}
                </div>
                <button className="btn btn-primary mt-4" disabled={!!busy || answered === 0 || (answered < d.members.length && !timeUp)} onClick={() => run("start", "start")}>
                  {busy === "start" ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />} {t("Find our {n} places", { n: 10 })}
                </button>
                {answered === 0 ? <p className="meta mt-2">{t("At least one person needs to answer first.")}</p>
                  : answered < d.members.length && !timeUp && <p className="meta mt-2">{t("You can start early once everyone who joined has answered.")}</p>}
              </section>
            )}
            {!d.isHost && (
              <AnswerTimer deadline={d.answerDeadline} />
            )}
          </>
        )}
        {err && <p role="alert" className="rounded-xl bg-peach/60 p-3 text-[14.5px]">{err}</p>}

        {d.pins.length > 0 && (
          <section aria-labelledby="pins-h">
            <h2 id="pins-h" className="text-[15px] font-bold text-pine">{t("Added by the group")}</h2>
            <ul className="mt-2 flex gap-3 overflow-x-auto pb-1">
              {d.pins.map((p) => (
                <li key={p.id} className="w-48 shrink-0">
                  <Link href={`/place/${p.id}`} className="block overflow-hidden rounded-[16px] border border-line">
                    <PlaceArt place={p} className="aspect-[16/10]" />
                    <p dir="auto" className="truncate p-2.5 text-[14px] font-semibold text-pine">{placeName(p, t.lang)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="space-y-5 lg:col-span-5">
        <section aria-labelledby="mem-h" className="panel p-5">
          <h2 id="mem-h" className="flex items-center gap-2 text-[16px] font-bold text-pine"><Users className="h-4.5 w-4.5" aria-hidden="true" /> {t("Group")} <span className="font-normal text-ink-soft tabular">{t("{a}/{b}", { a: d.members.length, b: d.groupSize })}</span></h2>
          <div className="mt-1"><Members d={d} /></div>
        </section>
        {!(isNew && d.isHost && d.status === "lobby") && d.status !== "done" && <Invite code={code} name={d.name} highlight={false} />}
        <GroupTools d={d} act={act} />
      </aside>
    </div>
  );
}
