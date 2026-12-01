"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { StudySession, Task } from "./types";

function useRange<T>(path: string | null, pick: (body: unknown) => T, fallbackError: string, version: number) {
  const [data, setData] = useState<{ key: string; value: T } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    api<unknown>(path)
      .then((body) => {
        if (cancelled) return;
        setData({ key: path, value: pick(body) });
        setError(null);
      })
      .catch((e) => !cancelled && setError(e instanceof ApiError ? e.message : fallbackError));
    return () => {
      cancelled = true;
    };
    // `pick` and `fallbackError` are static per call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, version]);

  return { data: data && data.key === path ? data.value : null, stale: data?.value ?? null, error };
}

export function useTasks(from: string, to: string, version: number) {
  const { data, error } = useRange(
    from && to ? `/api/tasks?from=${from}&to=${to}` : null,
    (b) => (b as { tasks: Task[] }).tasks,
    "خطا در دریافت تکلیف‌ها",
    version,
  );
  return { tasks: data, error };
}

export function useSessions(from: string, to: string, version: number) {
  const { data, stale, error } = useRange(
    from && to ? `/api/sessions?from=${from}&to=${to}` : null,
    (b) => (b as { sessions: StudySession[] }).sessions.filter((s) => s.status === "finished"),
    "خطا در دریافت جلسه‌ها",
    version,
  );
  return { sessions: data, previous: stale, error };
}
