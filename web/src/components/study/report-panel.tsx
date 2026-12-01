"use client";

import { useState, type ReactNode } from "react";
import { addDays, formatShort, jalaliLabel, jalaliMonthRange, tehranTimestamp, weekDays } from "@/lib/time";
import { useSessions } from "./data";
import type { StudySession } from "./types";
import { Card, ErrorText, RoundButton, subjectColor, TabHeader } from "./ui";

type Mode = "day" | "week" | "month";
type Point = { key: string; label: string; hours: number };

const MODES: { id: Mode; label: string }[] = [
  { id: "day", label: "روز" },
  { id: "week", label: "هفته" },
  { id: "month", label: "ماه" },
];

const fa = (n: number, digits = 0) => n.toLocaleString("fa-IR", { maximumFractionDigits: digits });

function periodOf(mode: Mode, anchor: string): [string, string] {
  if (mode === "day") return [anchor, anchor];
  if (mode === "week") {
    const w = weekDays(anchor);
    return [w[0], w[6]];
  }
  return jalaliMonthRange(anchor);
}

function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

const sum = (list: StudySession[]) => list.reduce((t, s) => t + (s.netMs ?? 0), 0);

function hourlyPoints(day: string, list: StudySession[]): Point[] {
  const buckets = new Array<number>(24).fill(0);
  const dayStart = tehranTimestamp(day, "00:00");
  for (const s of list) {
    if (!s.endedAt || !s.netMs) continue;
    const ratio = s.netMs / (s.endedAt - s.startedAt);
    for (let h = 0; h < 24; h++) {
      const a = Math.max(s.startedAt, dayStart + h * 3_600_000);
      const b = Math.min(s.endedAt, dayStart + (h + 1) * 3_600_000);
      if (b > a) buckets[h] += ((b - a) * ratio) / 3_600_000;
    }
  }
  return buckets.map((hours, h) => ({ key: String(h), label: h % 4 === 0 ? fa(h) : "", hours }));
}

function Trend({ now, before }: { now: number; before: number }) {
  if (!before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span className={`text-[11px] font-bold ${up ? "text-[#3FB884]" : "text-[#E5484D]"}`} dir="ltr">
      {up ? "↑" : "↓"}
      {fa(Math.abs(pct))}٪
    </span>
  );
}

function StatTile({ bg, color, icon, value, label, trend }: { bg: string; color: string; icon: ReactNode; value: string; label: string; trend?: ReactNode }) {
  return (
    <div className="neo-raised-sm flex h-[128px] w-[132px] shrink-0 snap-start flex-col justify-between rounded-[24px] p-3.5" style={{ backgroundColor: bg }}>
      <div className="flex items-start justify-between">
        <span className="neo-inset-sm grid size-10 place-items-center rounded-full" style={{ color }}>
          {icon}
        </span>
        {trend}
      </div>
      <div>
        <p className="text-[13px] font-black leading-snug text-[#1F1D36]">{value}</p>
        <p className="mt-0.5 text-[11px] font-medium text-[#6E6B8A]">{label}</p>
      </div>
    </div>
  );
}

const iconProps = { viewBox: "0 0 24 24", className: "size-5", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

function StudyChart({ points, selected, onSelect }: { points: Point[]; selected: number; onSelect: (i: number) => void }) {
  const W = 300;
  const H = 168;
  const padR = 26;
  const padL = 6;
  const padT = 30;
  const padB = 24;
  const max = Math.max(1, Math.ceil(Math.max(...points.map((p) => p.hours))));
  const ticks = Array.from({ length: 5 }, (_, i) => (max / 4) * i);
  const step = (W - padR - padL) / points.length;
  const x = (i: number) => W - padR - step * (i + 0.5);
  const y = (h: number) => H - padB - (h / max) * (H - padT - padB);
  const barW = Math.max(3, Math.min(16, step * 0.42));
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.hours).toFixed(1)}`).join(" ");
  const sel = points[selected];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} direction="ltr" className="w-full touch-manipulation [direction:ltr]" role="img" aria-label="نمودار ساعت مطالعه">
      <defs>
        <linearGradient id="bar-soft" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#B9B0FA" stopOpacity="0.55" />
          <stop offset="1" stopColor="#B9B0FA" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="bar-strong" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7B6CF6" />
          <stop offset="1" stopColor="#7B6CF6" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}>
          <text x={W - 2} y={y(t) + 3} textAnchor="end" className="fill-[#A3A1BC] text-[9px] font-medium">
            {fa(t, 1)}
          </text>
          <line x1={padL} x2={W - padR + 2} y1={y(t)} y2={y(t)} stroke="#F1EFFB" strokeDasharray={t ? "3 4" : undefined} />
        </g>
      ))}
      {points.map((p, i) => (
        <g key={p.key} onClick={() => onSelect(i)} className="cursor-pointer">
          <rect x={x(i) - step / 2} y={padT - 10} width={step} height={H - padT - padB + 10} fill="transparent" />
          <rect
            x={x(i) - barW / 2}
            y={y(p.hours)}
            width={barW}
            height={Math.max(0, H - padB - y(p.hours))}
            rx={Math.min(5, barW / 2)}
            fill={i === selected ? "url(#bar-strong)" : "url(#bar-soft)"}
          />
          {p.label && (
            <text x={x(i)} y={H - 6} textAnchor="middle" className={`text-[9.5px] font-semibold ${i === selected ? "fill-[#7B6CF6]" : "fill-[#A3A1BC]"}`}>
              {p.label}
            </text>
          )}
        </g>
      ))}
      <path d={line} fill="none" stroke="#7B6CF6" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {points.length <= 12 &&
        points.map((p, i) => i !== selected && <circle key={p.key} cx={x(i)} cy={y(p.hours)} r="2.6" fill="#7B6CF6" />)}
      {sel && (
        <g>
          <circle cx={x(selected)} cy={y(sel.hours)} r="4.5" fill="white" stroke="#7B6CF6" strokeWidth="2" />
          <g transform={`translate(${Math.min(W - padR - 34, Math.max(36, x(selected)))} ${Math.max(14, y(sel.hours) - 18)})`}>
            <rect x="-34" y="-12" width="68" height="22" rx="11" fill="#1F1D36" />
            <text y="3" textAnchor="middle" direction="rtl" className="fill-white text-[10px] font-bold [direction:rtl]">
              {fa(sel.hours, 1)} ساعت
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}

function SubjectRing({ bySubject, total }: { bySubject: [string, number][]; total: number }) {
  const TICKS = 110;
  const segments: { subject: string; end: number }[] = [];
  let acc = 0;
  for (const [subject, ms] of bySubject) {
    acc += ms / total;
    segments.push({ subject, end: acc });
  }
  return (
    <div className="relative mx-auto size-[200px]">
      <svg viewBox="0 0 200 200" className="size-full">
        {Array.from({ length: TICKS }, (_, i) => {
          const f = i / TICKS;
          const a = f * Math.PI * 2 - Math.PI / 2;
          const seg = total ? segments.find((s) => f < s.end + 1e-9) : undefined;
          return (
            <line
              key={i}
              x1={100 + Math.cos(a) * 70}
              y1={100 + Math.sin(a) * 70}
              x2={100 + Math.cos(a) * 90}
              y2={100 + Math.sin(a) * 90}
              stroke={seg ? subjectColor(seg.subject) : "#ECE9FB"}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center px-8 text-center">
        <div className="max-w-[6.25rem]">
          <p className="text-[12px] font-black leading-snug text-[#1F1D36]">{formatShort(total)}</p>
          <p className="mt-0.5 text-[10px] font-medium text-[#8B89A6]">مجموع</p>
        </div>
      </div>
    </div>
  );
}

export function ReportPanel({ today, version, onBack }: { today: string; version: number; onBack: () => void }) {
  const [mode, setMode] = useState<Mode>("week");
  const [anchor, setAnchor] = useState(today);
  const [picked, setPicked] = useState<{ key: string; index: number } | null>(null);

  const [from, to] = periodOf(mode, anchor);
  const [prevFrom, prevTo] = periodOf(mode, addDays(from, -1));
  const { sessions, error } = useSessions(prevFrom, to, version);

  const all = sessions ?? [];
  const current = all.filter((s) => s.day >= from && s.day <= to);
  const previous = all.filter((s) => s.day >= prevFrom && s.day <= prevTo);
  const total = sum(current);
  const prevTotal = sum(previous);
  const manual = sum(current.filter((s) => s.source === "manual"));
  const elapsedDays = daysBetween(from, to < today ? to : today).length || 1;
  const prevDays = daysBetween(prevFrom, prevTo).length;

  const byDay = new Map<string, number>();
  const subjects = new Map<string, number>();
  for (const s of current) {
    byDay.set(s.day, (byDay.get(s.day) ?? 0) + (s.netMs ?? 0));
    subjects.set(s.subject, (subjects.get(s.subject) ?? 0) + (s.netMs ?? 0));
  }
  const bySubject = [...subjects.entries()].filter(([, ms]) => ms > 0).sort((a, b) => b[1] - a[1]);

  const points: Point[] =
    mode === "day"
      ? hourlyPoints(from, current)
      : daysBetween(from, to).map((d, i, arr) => ({
        key: d,
        label:
          mode === "week"
            ? jalaliLabel(d, { weekday: "narrow" })
            : i % 5 === 0 || i === arr.length - 1
              ? jalaliLabel(d, { day: "numeric" })
              : "",
        hours: (byDay.get(d) ?? 0) / 3_600_000,
      }));
  const periodKey = `${mode}-${from}`;
  const todayIndex = points.findIndex((p) => p.key === today);
  const maxIndex = points.reduce((best, p, i) => (p.hours > points[best].hours ? i : best), 0);
  const selected = picked?.key === periodKey ? picked.index : todayIndex >= 0 ? todayIndex : maxIndex;

  const nextAnchor = addDays(to, 1);
  const canGoNext = nextAnchor <= today;
  const periodLabel =
    mode === "day"
      ? from === today
        ? "امروز"
        : jalaliLabel(from, { weekday: "long", day: "numeric", month: "long" })
      : mode === "week"
        ? `${jalaliLabel(from, { day: "numeric", month: "long" })} تا ${jalaliLabel(to, { day: "numeric", month: "long" })}`
        : jalaliLabel(from, { month: "long", year: "numeric" });

  return (
    <div className="space-y-5">
      <TabHeader
        title="گزارش"
        onBack={onBack}
        action={
          <RoundButton label="برگشت به امروز" onClick={() => setAnchor(today)}>
            <svg {...iconProps}>
              <rect x="4" y="5" width="16" height="15" rx="3" />
              <path d="M8 3v4M16 3v4M4 10h16M9 14h2M13 14h2M9 17h2" />
            </svg>
          </RoundButton>
        }
      />

      <div className="neo-inset grid grid-cols-3 rounded-full p-1.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id);
              setAnchor(today);
            }}
            className={`h-11 rounded-full text-[15px] font-semibold transition ${mode === m.id ? "neo-primary" : "text-[#6E6B8A]"
              }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between px-1 text-sm">
        <button type="button" onClick={() => setAnchor(addDays(from, -1))} className="neo-raised-sm grid size-8 place-items-center rounded-full text-[#7B6CF6]" aria-label="بازه‌ی قبل">
          ›
        </button>
        <span className="font-semibold text-[#1F1D36]">{periodLabel}</span>
        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => setAnchor(nextAnchor)}
          className="neo-raised-sm grid size-8 place-items-center rounded-full text-[#7B6CF6] disabled:opacity-30"
          aria-label="بازه‌ی بعد"
        >
          ‹
        </button>
      </div>

      <ErrorText error={error} />

      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <StatTile
          bg="#ECE8FE"
          color="#7B6CF6"
          value={formatShort(total)}
          label="زمان مطالعه"
          trend={<Trend now={total} before={prevTotal} />}
          icon={
            <svg {...iconProps}>
              <circle cx="12" cy="13" r="7.5" />
              <path d="M12 9.5V13l2 1.5M10 3h4" />
            </svg>
          }
        />
        <StatTile
          bg="#E3F0FE"
          color="#4A97EE"
          value={fa(current.length)}
          label="جلسه"
          trend={<Trend now={current.length} before={previous.length} />}
          icon={
            <svg {...iconProps}>
              <rect x="5" y="4" width="14" height="16" rx="2.5" />
              <path d="M9 9h6M9 12.5h6M9 16h3" />
            </svg>
          }
        />
        <StatTile
          bg="#E1F5EB"
          color="#3FB884"
          value={formatShort(total / elapsedDays)}
          label="میانگین روزانه"
          trend={<Trend now={total / elapsedDays} before={prevTotal / prevDays} />}
          icon={
            <svg {...iconProps}>
              <path d="m4 16 5-5 4 3 7-7" />
              <path d="M15 7h5v5" />
            </svg>
          }
        />
        <StatTile
          bg="#FDEBDD"
          color="#EE8A45"
          value={formatShort(manual)}
          label="دستی (خوداظهاری)"
          icon={
            <svg {...iconProps}>
              <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
              <path d="m13.5 6.5 4 4" />
            </svg>
          }
        />
      </div>

      <Card title={mode === "day" ? "زمان مطالعه در طول روز (ساعت)" : "زمان مطالعه (ساعت)"}>
        <StudyChart points={points} selected={selected} onSelect={(index) => setPicked({ key: periodKey, index })} />
      </Card>

      <Card title="سهم درس‌ها">
        <SubjectRing bySubject={bySubject} total={total} />
        {bySubject.length === 0 ? (
          <p className="mt-2 text-center text-sm text-[#8B89A6]">در این بازه جلسه‌ای ثبت نشده.</p>
        ) : (
          <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-3">
            {bySubject.slice(0, 6).map(([subject, ms]) => (
              <li key={subject} className="flex items-stretch gap-2">
                <span className="w-1 rounded-full" style={{ backgroundColor: subjectColor(subject) }} />
                <span className="min-w-0">
                  <span className="block truncate text-xs text-[#6E6B8A]">{subject}</span>
                  <span className="text-[15px] font-bold text-[#1F1D36]">{formatShort(ms)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
