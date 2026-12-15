"use client";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { api } from "@/lib/client";
import { useT } from "./Lang";

let savedIds: Promise<Set<string>> | null = null;
const loadSaved = () =>
  (savedIds ??= api<{ saved: { place: { id: string } }[] }>("/api/saved").then((j) => new Set(j.saved.map((s) => s.place.id))).catch(() => new Set<string>()));

export function SaveButton({ placeId, compact = false, collection, city }: { placeId: string; compact?: boolean; collection?: string; city?: string }) {
  const t = useT();
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    loadSaved().then((s) => setSaved(s.has(placeId)));
  }, [placeId]);
  async function toggle() {
    setBusy(true);
    setErr("");
    try {
      if (saved) await api(`/api/saved?id=${encodeURIComponent(placeId)}`, undefined, "DELETE");
      else await api("/api/saved", { placeId, collection, city });
      const s = await loadSaved();
      saved ? s.delete(placeId) : s.add(placeId);
      setSaved(!saved);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const I = saved ? BookmarkCheck : Bookmark;
  return (
    <>
      <button
        type="button"
        onClick={toggle}
        disabled={busy || saved === null}
        aria-pressed={!!saved}
        className={`btn ${compact ? "h-9 min-h-0 px-3 text-[13.5px]" : ""} ${saved ? "btn-pine" : "btn-ghost"}`}
      >
        <I className="h-4 w-4" aria-hidden="true" /> {saved ? t("Saved") : t("Save")}
      </button>
      {err && <span role="alert" className="text-[13px] text-terracotta-deep">{err}</span>}
    </>
  );
}
