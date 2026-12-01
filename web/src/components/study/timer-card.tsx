"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, newId } from "@/lib/api";
import { formatClock } from "@/lib/time";
import type { StudySession } from "./types";

type SessionResponse = { session: StudySession | null; serverNow: number };

function elapsedMs(s: StudySession, now: number): number {
  const until = s.status === "paused" && s.openPauseAt ? s.openPauseAt : now;
  return until - s.startedAt - s.pauseMs;
}

export type Timer = ReturnType<typeof useTimer>;

export function useTimer(onChanged: () => void) {
  const [session, setSession] = useState<StudySession | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clockOffset, setClockOffset] = useState(0);

  const apply = useCallback((res: SessionResponse) => {
    setClockOffset(res.serverNow - Date.now());
    setSession(res.session);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api<SessionResponse>("/api/sessions/active")
      .then((res) => !cancelled && apply(res))
      .catch(() => {})
      .finally(() => !cancelled && setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, [apply]);

  async function run(fn: () => Promise<void>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.code === "ACTIVE_SESSION") {
        apply(await api<SessionResponse>("/api/sessions/active"));
      }
      setError(e instanceof ApiError ? e.message : "خطای غیرمنتظره");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const start = (subject: string) =>
    run(async () => {
      apply(await api<SessionResponse>("/api/sessions/start", { method: "POST", body: { id: newId(), subject } }));
    });

  const act = (action: "pause" | "resume" | "finish") =>
    run(async () => {
      if (!session) return;
      const res = await api<SessionResponse>(`/api/sessions/${session.id}`, { method: "POST", body: { action } });
      if (action === "finish") {
        setSession(null);
        onChanged();
      } else {
        apply(res);
      }
    });

  return { session, loaded, busy, error, clockOffset, start, act };
}

export function LiveClock({ session, clockOffset, className }: { session: StudySession; clockOffset: number; className?: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (session.status !== "running") return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [session.status]);

  return (
    <span dir="ltr" className={`font-[family-name:var(--font-jost)] tabular-nums ${className ?? ""}`}>
      {formatClock(elapsedMs(session, now + clockOffset))}
    </span>
  );
}
