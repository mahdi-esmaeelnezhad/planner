"use client";

import { useState, type FormEvent } from "react";
import { api, ApiError, newId } from "@/lib/api";
import { addDays, jalaliLabel, persianDigitInput, toLatinDigits } from "@/lib/time";
import type { Task } from "./types";
import { listRevealStyle } from "./decor";
import { cardShadow, EmptyState, ErrorText, inputClass, NeoSelect, primaryButton, ProgressRing, subjectColor, SubjectIcon, SubjectInput } from "./ui";

function estimateLabel(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  const fa = (n: number) => n.toLocaleString("fa-IR");
  if (!h) return `${fa(m)} دقیقه`;
  return m ? `${fa(h)} ساعت و ${fa(m)} دقیقه` : `${fa(h)} ساعت`;
}

function TaskRow({
  task,
  studiedMs,
  moveTargets,
  onChanged,
  revealIndex,
}: {
  task: Task;
  studiedMs: number;
  moveTargets: string[];
  onChanged: () => void;
  revealIndex: number;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tomorrow = addDays(task.day, 1);
  const pct = task.estimateMin ? (studiedMs / 60000 / task.estimateMin) * 100 : 0;

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setOpen(false);
      onChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "خطای غیرمنتظره");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`list-rise-in p-3 ${cardShadow}`} style={listRevealStyle(revealIndex)}>
      <div className="flex items-center gap-3">
        <SubjectIcon subject={task.subject} />
        <button type="button" onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 text-right">
          <span className={`block truncate text-[15px] font-bold ${task.done ? "text-[#A3A1BC] line-through" : "text-[#1F1D36]"}`}>
            {task.title}
          </span>
          <span className="mt-1.5 flex items-center gap-3 text-xs font-medium text-[#8B89A6]">
            {task.estimateMin ? (
              <span className="flex items-center gap-1">
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 2" strokeLinecap="round" />
                </svg>
                {estimateLabel(task.estimateMin)}
              </span>
            ) : null}
            {task.subject && (
              <span className="flex items-center gap-1">
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                  <path d="M6 4h10a2 2 0 0 1 2 2v14l-3-2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
                </svg>
                {task.subject}
              </span>
            )}
          </span>
        </button>
        <ProgressRing pct={pct} color={subjectColor(task.subject)} done={task.done} />
      </div>

      {open && (
        <div className="mt-3 space-y-2 border-t border-dashed border-[#ECE9FB] pt-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => api(`/api/tasks/${task.id}`, { method: "PATCH", body: { done: !task.done } }))}
            className={`h-10 w-full rounded-2xl text-sm font-bold transition active:scale-[0.98] ${task.done ? "bg-[#F7F6FE] text-[#8B89A6]" : "bg-[#E7F7EF] text-[#2F9E6B]"
              }`}
          >
            {task.done ? "برگرداندن به انجام‌نشده" : "✓ انجام شد"}
          </button>
          {!task.done && (
            <div className="flex items-center gap-2 text-xs">
              <NeoSelect
                action
                value=""
                disabled={busy}
                title="انتقال به روز دیگر"
                placeholder="انتقال به روز دیگر"
                onChange={(day) => run(() => api(`/api/tasks/${task.id}`, { method: "PATCH", body: { day } }))}
                options={[tomorrow, ...moveTargets.filter((d) => d !== task.day && d !== tomorrow)].map((d) => ({
                  value: d,
                  label: `${d === tomorrow ? "فردا — " : ""}${jalaliLabel(d, { weekday: "long", day: "numeric", month: "long" })}`,
                }))}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => api(`/api/tasks/${task.id}`, { method: "DELETE" }))}
                className="h-10 rounded-2xl bg-[#FDECEC] px-4 font-bold text-[#E5484D]"
              >
                حذف
              </button>
            </div>
          )}
        </div>
      )}
      <ErrorText error={error} />
    </li>
  );
}

export function TaskList({
  tasks,
  error,
  studied,
  moveTargets,
  onChanged,
  emptyText = "برای این روز تکلیفی نداری.",
}: {
  tasks: Task[] | null;
  error: string | null;
  studied: Map<string, number>;
  moveTargets: string[];
  onChanged: () => void;
  emptyText?: string;
}) {
  if (error) return <ErrorText error={error} />;
  if (!tasks) return <div className="h-20 animate-pulse rounded-[26px] bg-white/70" />;
  if (tasks.length === 0) return <EmptyState name="tasks-empty" text={emptyText} />;
  return (
    <ul className="space-y-3">
      {tasks.map((t, i) => (
        <TaskRow
          key={t.id}
          task={t}
          studiedMs={t.subject ? (studied.get(t.subject) ?? 0) : 0}
          moveTargets={moveTargets}
          onChanged={onChanged}
          revealIndex={i}
        />
      ))}
    </ul>
  );
}

export function AddTaskForm({ days, defaultDay, onDone }: { days: string[]; defaultDay: string; onDone: () => void }) {
  const [form, setForm] = useState({ title: "", subject: "", estimate: "", day: defaultDay });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const estimate = toLatinDigits(form.estimate).trim();
    setBusy(true);
    setError(null);
    try {
      await api("/api/tasks", {
        method: "POST",
        body: { id: newId(), title: form.title, subject: form.subject, day: form.day, estimateMin: estimate ? Number(estimate) : null },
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
      <input
        placeholder="عنوان (مثلاً تمرین فصل ۳)"
        value={form.title}
        onChange={(e) => setForm({ ...form, title: e.target.value })}
        className={inputClass}
        maxLength={120}
      />
      <SubjectInput value={form.subject} onChange={(subject) => setForm({ ...form, subject })} />
      <div className="grid grid-cols-2 gap-2">
        <NeoSelect
          value={form.day}
          onChange={(day) => setForm({ ...form, day })}
          title="روز برنامه"
          options={days.map((d, i) => ({
            value: d,
            label: i === 0 ? "امروز" : i === 1 ? "فردا" : jalaliLabel(d, { weekday: "long", day: "numeric", month: "long" }),
          }))}
        />
        <input
          inputMode="numeric"
          placeholder="تخمین (دقیقه)"
          value={form.estimate}
          onChange={(e) => setForm({ ...form, estimate: persianDigitInput(e.target.value) })}
          className={inputClass}
        />
      </div>
      <p className="text-[11px] leading-5 text-[#8B89A6]">تخمین فقط برای برنامه‌ریزی است و جزو زمان مطالعه حساب نمی‌شود.</p>
      <button type="submit" disabled={busy || !form.title.trim()} className={`${primaryButton} w-full`}>
        افزودن به برنامه
      </button>
      <ErrorText error={error} />
    </form>
  );
}
