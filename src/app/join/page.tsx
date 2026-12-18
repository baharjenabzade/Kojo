"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import AdmitOneTicket from "@/components/ui/admit-one-ticket";
import { AppShell } from "@/components/Nav";
import { api } from "@/lib/client";
import { useT } from "@/components/Lang";
import sunnyCafe from "../../../public/art/sunny-cafe.webp";

const LEN = 6;
/** Where the ticket's perforation sits, as % of its width (562 / 741 in the ticket geometry). */
const PERF = 75.84;

export default function JoinPage() {
  const router = useRouter();
  const t = useT();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const [shake, setShake] = useState(false);
  const [torn, setTorn] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const full = code.length === LEN;

  const fail = (msg: string) => {
    setErr(msg);
    setShake(true);
  };

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (!full) return fail(t("Codes are 6 letters and numbers, like K7Q2MD."));
    setBusy(true);
    try {
      await api(`/api/adventures/${code}`);
      // The pass is only on wide screens: tear its stub, then board.
      const seen = matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)").matches;
      setTorn(true);
      if (seen) await new Promise((r) => setTimeout(r, 700));
      router.push(`/a/${code}`);
    } catch (x) {
      fail((x as Error).message);
      setBusy(false);
    }
  }

  const ticket = (
    <AdmitOneTicket
      tilt={{}}
      width={250}
      name={code.padEnd(LEN, "·")}
      presenter="kojo"
      event={t("Group pass")}
      venue={full ? t("Ready to board") : t("Waiting for your code")}
      dates={`${code.length}/${LEN}`}
      stubText={t("Admit one")}
      watermark={String(LEN)}
    />
  );

  return (
    <AppShell>
      <div className="sheet grid overflow-hidden lg:grid-cols-12">
        {/* The café drifts slowly; a group pass floats over it and fills in as you type. */}
        <div className="relative hidden min-h-[580px] overflow-hidden lg:col-span-5 lg:block">
          <Image src={sunnyCafe} alt={t("Illustration of a sunny café with orange walls, big windows, plants and laid tables")} fill quality={90} placeholder="blur" sizes="(min-width: 1024px) 40vw, 100vw" className="join-drift object-cover object-[50%_60%]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(20_24_34/0)_45%,rgb(20_24_34/0.45))]" aria-hidden="true" />
          {/* Admit-one ticket that fills in as the code is typed; the texture is a live dithering shader. Ticket layout is LTR by design. */}
          <div dir="ltr" className={`join-pass absolute bottom-6 end-6 -rotate-3 drop-shadow-[0_18px_30px_rgb(20_24_34/0.35)] ${shake ? "join-shake" : full && !torn ? "join-stamp" : ""}`} aria-hidden="true">
            {/* Torn: the body keeps everything left of the perforation; a copy clipped to the stub falls away. */}
            <div className={torn ? "join-tug" : ""} style={torn ? { clipPath: `inset(0 ${100 - PERF}% 0 0)` } : undefined}>{ticket}</div>
            {torn && <div className="join-tear absolute inset-0" style={{ clipPath: `inset(0 0 0 ${PERF}%)`, transformOrigin: `${PERF}% 100%` }}>{ticket}</div>}
          </div>
        </div>

        <div className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
          <div className="max-w-xl">
            <h1 className="display join-rise text-[clamp(2.2rem,4.4vw,3.2rem)] font-semibold leading-tight text-pine">
              {t("Join a group")}
            </h1>
            <p className="join-rise mt-2 text-[16px] text-ink-soft" style={{ animationDelay: "90ms" }}>
              {t("Enter the code your friend shared. Opened a link instead? You're already in the right place.")}
            </p>

            <form onSubmit={go} noValidate className="join-rise mt-8" style={{ animationDelay: "180ms" }}>
              <label htmlFor="code" className="label">{t("Join code")}</label>
              {/* One real input (typing, paste, autofill, screen readers) under six flip tiles that only show it. */}
              <div className={`relative ${shake ? "join-shake" : ""}`} onClick={() => input.current?.focus()} onAnimationEnd={(e) => e.animationName === "join-shake" && setShake(false)}>
                <input
                  ref={input}
                  id="code"
                  dir="ltr"
                  className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
                  value={code}
                  maxLength={LEN + 1}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onChange={(e) => { setCode(e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, LEN)); setErr(""); }}
                  aria-invalid={!!err}
                  aria-describedby={err ? "code-err" : "code-hint"}
                />
                <div dir="ltr" className="grid grid-cols-6 gap-2 sm:gap-3" aria-hidden="true">
                  {Array.from({ length: LEN }, (_, i) => {
                    const ch = code[i];
                    const caret = focused && i === Math.min(code.length, LEN - 1) && !full;
                    return (
                      <span key={i} className="join-tile" style={{ "--i": i } as React.CSSProperties}>
                      <span
                        className={`relative grid aspect-[4/5] place-items-center rounded-[16px] border-2 text-[clamp(1.6rem,4vw,2.3rem)] font-bold tabular transition-[background-color,border-color,color,transform] duration-300 ${
                          full ? "join-done border-forest bg-forest text-white" : ch ? "border-pine bg-sheet text-pine" : caret ? "border-forest bg-sheet" : "border-line bg-sand/60 text-ink-soft/40"
                        }`}
                        style={{ "--i": i } as React.CSSProperties}
                      >
                        {/* Split-flap seam */}
                        <span className={`absolute inset-x-0 top-1/2 h-px ${full ? "bg-white/25" : "bg-line"}`} />
                        {ch ? <span key={ch + i} className="join-flap">{ch}</span> : caret ? <span className="join-caret h-[45%] w-[3px] rounded-full bg-forest" /> : <span className="text-[0.6em]">·</span>}
                      </span>
                      </span>
                    );
                  })}
                </div>
              </div>
              {err ? (
                <p id="code-err" role="alert" className="mt-3 text-[14px] text-terracotta-deep">{err}</p>
              ) : (
                <p id="code-hint" className="meta mt-3">{t("6 letters and numbers, like K7Q2MD. Pasting works too.")}</p>
              )}
              <button className={`group btn btn-primary mt-6 h-13 w-full text-[16px] ${full && !busy ? "join-ready" : ""}`} disabled={busy}>
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null} {t("Find adventure")}
                {!busy && <ArrowRight className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-1 rtl:-scale-x-100" aria-hidden="true" />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
