"use client";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { useT } from "@/components/Lang";
import { api } from "@/lib/client";
import crosswalk from "../../../public/art/crosswalk.webp";
import shoes from "../../../public/art/shoes-circle.webp";

function Form() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">(params.get("mode") === "signup" ? "signup" : "signin");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => { setF({ ...f, [k]: e.target.value }); setErr(""); };
  // Only same-site paths, so a crafted link can't send people elsewhere after signing in.
  const next = params.get("next")?.startsWith("/") && !params.get("next")!.startsWith("//") ? params.get("next")! : "/dashboard";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/auth", { action: mode, ...f });
      router.push(next);
      router.refresh();
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  }

  const signup = mode === "signup";
  return (
    <div className="sheet grid overflow-hidden lg:grid-cols-12">
      <div className="relative hidden min-h-[600px] lg:col-span-5 lg:block">
        {signup ? (
          <Image key="up" src={crosswalk} alt={t("Illustration of people crossing a striped orange crosswalk, seen from above")} fill quality={90} placeholder="blur" sizes="40vw" className="object-cover object-[50%_45%]" />
        ) : (
          <Image key="in" src={shoes} alt={t("Illustration of friends' colourful shoes in a circle on a patterned tile floor")} fill quality={90} placeholder="blur" sizes="40vw" className="object-cover" />
        )}
      </div>
      <div className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
    <div className="max-w-md">
      <h1 className="display text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-tight text-pine">{signup ? t("Create your account") : t("Welcome back")}</h1>
      <p className="mt-2 text-[16px] text-ink-soft">
        {signup ? t("Keep your groups, saved places and taste on every device.") : t("Sign in to pick up your groups and saved places.")}
      </p>

      <div className="mt-6 grid grid-cols-2 rounded-full bg-sand p-1" role="group" aria-label={t("Account")}>
        {(["signin", "signup"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setErr(""); }} className={`h-10 rounded-full text-[14.5px] font-semibold transition-colors ${mode === m ? "bg-sheet text-pine shadow-[var(--shadow-soft)]" : "text-ink-soft hover:text-pine"}`}>
            {m === "signin" ? t("Sign in") : t("Create account")}
          </button>
        ))}
      </div>

      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        {signup && (
          <div>
            <label htmlFor="name" className="label">{t("Your nickname")}</label>
            <input id="name" className="field" value={f.name} onChange={set("name")} maxLength={24} autoComplete="nickname" placeholder={t("e.g. Sara")} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="label">{t("Email")}</label>
          <input id="email" type="email" dir="ltr" className="field" value={f.email} onChange={set("email")} autoComplete="email" inputMode="email" required aria-invalid={!!err} aria-describedby={err ? "auth-err" : undefined} />
        </div>
        <div>
          <label htmlFor="password" className="label">{t("Password")}</label>
          <div className="relative">
            <input id="password" type={show ? "text" : "password"} dir="ltr" className="field pe-12" value={f.password} onChange={set("password")} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} required aria-invalid={!!err} aria-describedby={signup ? "pw-hint" : err ? "auth-err" : undefined} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute end-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-ink-soft hover:text-pine" aria-label={show ? t("Hide password") : t("Show password")} aria-pressed={show}>
              {show ? <EyeOff className="h-4.5 w-4.5" aria-hidden="true" /> : <Eye className="h-4.5 w-4.5" aria-hidden="true" />}
            </button>
          </div>
          {signup && <p id="pw-hint" className="meta mt-1.5">{t("At least 8 characters.")}</p>}
        </div>
        {err && <p id="auth-err" role="alert" className="rounded-xl bg-peach/60 p-3 text-[14.5px] text-ink">{err}</p>}
        <button className="btn btn-primary h-13 w-full text-[16px]" disabled={busy}>
          {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />} {signup ? t("Create account") : t("Sign in")}
        </button>
      </form>

      <p className="meta mt-5 leading-relaxed">
        {signup
          ? t("Kojo learns from your votes, saved places and quiz answers to suggest places you and your groups will like. It keeps them with your account and uses them only for suggestions.")
          : t("Anything you did here as a guest moves into your account when you sign in.")}
      </p>
    </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <AppShell>
      <Suspense><Form /></Suspense>
    </AppShell>
  );
}
