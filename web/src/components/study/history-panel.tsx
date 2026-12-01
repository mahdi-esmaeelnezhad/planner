"use client";

import { useState, type FormEvent } from "react";
import { api, ApiError, newId } from "@/lib/api";
import { addDays, formatShort, jalaliLabel, persianDigitInput, TEHRAN_TZ, toLatinDigits } from "@/lib/time";
import { useSessions } from "./data";
import { cardShadow, ConfirmSheet, EmptyState, ErrorText, Illustration, inputClass, NeoSelect, primaryButton, SubjectIcon, SubjectInput, TabHeader } from "./ui";

const HISTORY_DAYS = 14;
const MANUAL_DAYS = 7;

const timeFmt = new Intl.DateTimeFormat("fa-IR", { timeZone: TEHRAN_TZ, hour: "2-digit", minute: "2-digit" });

export function ManualSessionForm({ today, onDone }: { today: string; onDone: () => void }) {
  const [form, setForm] = useState({ subject: "", day: today, start: "", end: "", pause: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const pause = toLatinDigits(form.pause).trim();
    setBusy(true);
    setError(null);
    try {
      await api("/api/sessions", {
        method: "POST",
        body: { id: newId(), subject: form.subject, day: form.day, start: form.start, end: form.end, pauseMin: pause ? Number(pause) : 0 },
      });
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "خطای غیرمنتظره");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <SubjectInput value={form.subject} onChange={(subject) => setForm({ ...form, subject })} />
      <NeoSelect
        value={form.day}
        onChange={(day) => setForm({ ...form, day })}
        title="تاریخ جلسه"
        options={Array.from({ length: MANUAL_DAYS }, (_, i) => addDays(today, -i)).map((d, i) => ({
          value: d,
          label: `${i === 0 ? "امروز — " : i === 1 ? "دیروز — " : ""}${jalaliLabel(d, { weekday: "long", day: "numeric", month: "long" })}`,
        }))}
      />
      <div className="grid grid-cols-3 gap-2">
        <label className="text-xs font-semibold text-[#8B89A6]">
          شروع
          <input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} className={`${inputClass} mt-1 px-2`} dir="ltr" />
        </label>
        <label className="text-xs font-semibold text-[#8B89A6]">
          پایان
          <input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} className={`${inputClass} mt-1 px-2`} dir="ltr" />
        </label>
        <label className="text-xs font-semibold text-[#8B89A6]">
          استراحت (دقیقه)
          <input inputMode="numeric" placeholder="۰" value={form.pause} onChange={(e) => setForm({ ...form, pause: persianDigitInput(e.target.value) })} className={`${inputClass} mt-1`} />
        </label>
      </div>
      <p className="text-[11px] leading-5 text-[#8B89A6]">جلسه‌های دستی با برچسب «خوداظهاری» نمایش داده می‌شوند.</p>
      <button type="submit" disabled={busy || !form.subject.trim() || !form.start || !form.end} className={`${primaryButton} w-full`}>
        ثبت جلسه
      </button>
      <ErrorText error={error} />
    </form>
  );
}

export function HistoryPanel({ today, version, onChanged, onBack }: { today: string; version: number; onChanged: () => void; onBack: () => void }) {
  const { sessions, error: loadError } = useSessions(addDays(today, -(HISTORY_DAYS - 1)), today, version);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  async function confirmRemove() {
    if (!deleteId) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/sessions/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "خطای غیرمنتظره");
    } finally {
      setBusy(false);
    }
  }

  const list = sessions ?? [];
  const days = [...new Set(list.map((s) => s.day))];
  const total = list.reduce((t, s) => t + (s.netMs ?? 0), 0);

  return (
    <div className="space-y-5">
      <TabHeader title="تاریخچه" onBack={onBack} />

      <section className="neo-tint-green relative h-auto min-h-[132px] overflow-hidden rounded-[28px] p-5 text-[#1F1D36]">
        <span className="neo-inset-sm absolute -bottom-12 left-6 size-36 rounded-full opacity-40" />
        <Illustration name="history-notebook" className="float-soft absolute -left-2 bottom-3 w-[46%]" />
        <div className="relative w-[55%]">
          <p className="text-xs font-medium text-[#3FB884]">{HISTORY_DAYS.toLocaleString("fa-IR")} روز اخیر</p>
          <p className="mt-1 text-lg font-black leading-snug text-[#1F1D36]">{formatShort(total)}</p>
          <p className="mt-1 text-xs font-medium text-[#6E6B8A]">در {list.length.toLocaleString("fa-IR")} جلسه</p>
        </div>
      </section>

      <ErrorText error={loadError ?? error} />
      {!sessions ? (
        <div className="neo-inset h-24 animate-pulse rounded-[26px]" />
      ) : days.length === 0 ? (
        <EmptyState name="history-notebook" text="هنوز جلسه‌ای ثبت نشده. با تایمر شروع کن یا از دکمه‌ی + جلسه‌ی دستی ثبت کن." />
      ) : (
        days.map((day) => (
          <section key={day}>
            <h3 className="mb-2 px-1 text-sm font-bold text-[#8B89A6]">
              {day === today ? "امروز" : day === addDays(today, -1) ? "دیروز" : jalaliLabel(day, { weekday: "long", day: "numeric", month: "long" })}
            </h3>
            <ul className="space-y-2.5">
              {list
                .filter((s) => s.day === day)
                .map((s) => (
                  <li key={s.id} className={`flex items-center gap-3 p-3 ${cardShadow}`}>
                    <SubjectIcon subject={s.subject} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-sm font-bold text-[#1F1D36]">
                        {s.subject}
                        {s.source === "manual" && (
                          <span className="rounded-full bg-[#FFF3E0] px-2 py-0.5 text-[10px] font-bold text-[#E8833A]">خوداظهاری</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-[#8B89A6]">
                        {timeFmt.format(s.startedAt)} تا {s.endedAt ? timeFmt.format(s.endedAt) : "هنوز تمام نشده"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm font-black text-[#1F1D36]">{formatShort(s.netMs ?? 0)}</span>
                      <button type="button" disabled={busy} onClick={() => setDeleteId(s.id)} className="text-[11px] font-semibold text-[#E5484D]/80">
                        حذف
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}

      <ConfirmSheet
        open={deleteId !== null}
        onClose={() => {
          if (!busy) setDeleteId(null);
        }}
        title="حذف جلسه"
        message="این جلسه حذف شود؟"
        busy={busy}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
