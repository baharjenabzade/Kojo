"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdventureView } from "./adventure";

export async function api<T>(url: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
  const res = await fetch(url, { method, body: body ? JSON.stringify(body) : undefined, headers: body ? { "Content-Type": "application/json" } : undefined });
  const json = await res.json().catch(() => ({ error: "The server sent an unreadable answer." }));
  if (!res.ok) throw Object.assign(new Error(json.error || "Something went wrong."), { data: json });
  return json as T;
}

/** Live adventure state: polls while the tab is visible. */
export function useAdventure(code: string, intervalMs = 2500) {
  const [data, setData] = useState<AdventureView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setData(await api<AdventureView>(`/api/adventures/${code}`));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      busy.current = false;
    }
  }, [code]);
  useEffect(() => {
    refresh();
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), intervalMs);
    return () => clearInterval(t);
  }, [refresh, intervalMs]);
  const act = useCallback(
    async (action: string, payload: Record<string, unknown> = {}) => {
      const next = await api<AdventureView>(`/api/adventures/${code}`, { action, ...payload });
      setData(next);
      return next;
    },
    [code],
  );
  return { data, error, refresh, act };
}

export function timeAgo(ts: number) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function formatWhen(date: string, time: string) {
  const d = new Date(`${date}T${time}`);
  return `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · ${d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" })}`;
}
