"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { AppShell } from "@/components/Nav";
import { api } from "@/lib/client";
import { useT } from "@/components/Lang";
import cafeInterior from "../../../public/art/cafe-interior.webp";

export default function JoinPage() {
  const router = useRouter();
  const t = useT();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    const c = code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (c.length !== 6) return setErr(t("Codes are 6 letters and numbers, like K7Q2MD."));
    setBusy(true);
    try {
      await api(`/api/adventures/${c}`);
      router.push(`/a/${c}`);
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  }
  return (
    <AppShell>
      <div className="sheet grid overflow-hidden lg:grid-cols-12">
        <div className="relative hidden min-h-[560px] lg:col-span-5 lg:block">
          <Image src={cafeInterior} alt={t("Illustration of a sunlit café with set tables, plants and a tall window")} fill unoptimized className="object-cover object-[50%_70%]" />
        </div>
        <div className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
        <div className="max-w-xl">
        <h1 className="display text-[clamp(2rem,4vw,2.8rem)] font-semibold leading-tight text-pine">{t("Join a group")}</h1>
        <p className="mt-2 text-[16px] text-ink-soft">{t("Enter the code your friend shared. Opened a link instead? You're already in the right place.")}</p>
        <form onSubmit={go} noValidate className="mt-6">
          <label htmlFor="code" className="label">{t("Join code")}</label>
          <input
            id="code"
            dir="ltr"
            className="field h-16 text-center text-[28px] font-bold uppercase tracking-[0.3em] tabular"
            value={code}
            maxLength={7}
            autoCapitalize="characters"
            autoComplete="off"
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(""); }}
            placeholder="K7Q2MD"
            aria-invalid={!!err}
            aria-describedby={err ? "code-err" : undefined}
          />
          {err && <p id="code-err" role="alert" className="mt-2 text-[14px] text-terracotta-deep">{err}</p>}
          <button className="btn btn-primary mt-5 h-13 w-full text-[16px]" disabled={busy}>
            {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />} {t("Find adventure")}
          </button>
        </form>
        </div>
        </div>
      </div>
    </AppShell>
  );
}
