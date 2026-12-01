"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";

export const INK = "#1F1D36";
export const MUTED = "#8B89A6";
export const PRIMARY = "#7B6CF6";

export const SUBJECTS = ["ریاضی", "فیزیک", "شیمی", "زیست", "ادبیات", "عربی", "دینی", "زبان انگلیسی"];

const SUBJECT_ART: Record<string, string> = {
  ریاضی: "/aster/subjects/math.png",
  فیزیک: "/aster/subjects/physics.png",
  شیمی: "/aster/subjects/chemistry.png",
  زیست: "/aster/subjects/biology.png",
  ادبیات: "/aster/subjects/literature.png",
  عربی: "/aster/subjects/arabic.png",
  دینی: "/aster/subjects/religion.png",
  "زبان انگلیسی": "/aster/subjects/english.png",
};

const SUBJECT_COLORS = ["#7B6CF6", "#5AA9F8", "#4CC38A", "#FF8A65", "#F5B544", "#E46BC6", "#38BDC5", "#5B6CF0"];

export function subjectColor(subject: string | null | undefined): string {
  if (!subject) return "#A3A1BC";
  const known = SUBJECTS.indexOf(subject);
  if (known >= 0) return SUBJECT_COLORS[known];
  let h = 0;
  for (const ch of subject) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SUBJECT_COLORS[h % SUBJECT_COLORS.length];
}

export const inputClass =
  "neo-inset h-12 w-full rounded-2xl border border-transparent px-4 text-sm font-medium text-[#1F1D36] outline-none placeholder:text-[#A3A1BC] focus:ring-2 focus:ring-[#7B6CF6]/35";

export const primaryButton =
  "neo-primary h-12 rounded-2xl px-4 text-sm font-bold transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none";

export const cardClass = "neo-raised rounded-[26px]";
export const cardShadow = cardClass;

export function Card({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={`p-4 ${cardShadow}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between">
          {title && <h2 className="text-base font-bold text-[#1F1D36]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-1">
      <h2 className="text-[19px] font-bold text-[#1F1D36]">{title}</h2>
      {action}
    </div>
  );
}

export function RoundButton({ label, onClick, children }: { label: string; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="neo-raised-sm grid size-12 shrink-0 place-items-center rounded-full text-[#1F1D36] transition active:scale-95"
    >
      {children}
    </button>
  );
}

export function TabHeader({ title, onBack, action }: { title: string; onBack: () => void; action?: ReactNode }) {
  return (
    <header className="flex items-center justify-between">
      <RoundButton label="بازگشت" onClick={onBack}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m9 6 6 6-6 6" />
        </svg>
      </RoundButton>
      <h1 className="text-xl font-bold text-[#1F1D36]">{title}</h1>
      {action ?? <span className="size-12" />}
    </header>
  );
}

export type IllustrationName =
  | "focus-books"
  | "timer-clock"
  | "plan-calendar"
  | "report-chart"
  | "tasks-empty"
  | "history-notebook";

const ILLUSTRATION_SIZE: Record<IllustrationName, [number, number]> = {
  "focus-books": [560, 410],
  "timer-clock": [560, 525],
  "plan-calendar": [560, 560],
  "report-chart": [560, 656],
  "tasks-empty": [560, 695],
  "history-notebook": [560, 351],
};

export function Illustration({ name, className, priority }: { name: IllustrationName; className?: string; priority?: boolean }) {
  const [w, h] = ILLUSTRATION_SIZE[name];
  return (
    <Image
      src={`/aster/art/${name}.png`}
      alt=""
      width={w}
      height={h}
      priority={priority}
      className={`pointer-events-none select-none object-contain ${className ?? ""}`}
    />
  );
}

export function EmptyState({ name, text }: { name: IllustrationName; text: string }) {
  return (
    <div className={`flex items-center gap-4 p-4 ${cardShadow}`}>
      <Illustration name={name} className="float-soft h-20 w-20 shrink-0" />
      <p className="text-sm font-medium leading-6 text-[#8B89A6]">{text}</p>
    </div>
  );
}

export function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="mt-2 text-sm font-medium text-[#E5484D]">{error}</p>;
}

export function SubjectInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <input
        list="aster-subjects"
        placeholder="درس (مثلاً ریاضی)"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
        maxLength={60}
      />
      <datalist id="aster-subjects">
        {SUBJECTS.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <div className="flex flex-wrap gap-1.5">
        {SUBJECTS.slice(0, 6).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className="rounded-full px-3 py-1 text-xs font-semibold transition"
            style={
              value === s
                ? { backgroundColor: subjectColor(s), color: "white" }
                : { backgroundColor: `${subjectColor(s)}1A`, color: subjectColor(s) }
            }
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SubjectIcon({ subject, size = "md" }: { subject: string | null; size?: "sm" | "md" }) {
  const color = subjectColor(subject);
  const art = subject ? SUBJECT_ART[subject] : null;
  const box = size === "sm" ? "size-10 rounded-[14px]" : "size-[52px] rounded-[18px]";
  const artBox = size === "sm" ? "size-8" : "size-10";
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden ${box}`}
      style={{
        background: art ? `linear-gradient(145deg, ${color}22, ${color}12)` : `linear-gradient(145deg, ${color}, ${color}D9)`,
        boxShadow: `4px 4px 8px var(--neo-shadow-dark), -3px -3px 6px var(--neo-shadow-light)`,
      }}
    >
      {art ? (
        <Image src={art} alt="" width={80} height={80} className={`${artBox} object-contain drop-shadow-sm`} />
      ) : (
        <svg viewBox="0 0 24 24" className={size === "sm" ? "size-5" : "size-6"} fill="none" stroke={art ? color : "white"} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="4.5" y="4" width="15" height="16" rx="2.5" />
          <path d="M12 4v16M7.5 8.5h2M7.5 11.5h2M14.5 8.5h2M14.5 11.5h2" />
        </svg>
      )}
    </span>
  );
}

export function ProgressRing({ pct, color, done }: { pct: number; color: string; done?: boolean }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const value = done ? 100 : Math.min(100, Math.max(0, pct));
  return (
    <span className="relative grid size-[54px] place-items-center">
      <svg viewBox="0 0 54 54" className="absolute inset-0 -rotate-90">
        <circle cx="27" cy="27" r={r} fill="none" stroke="#F0EEFB" strokeWidth="4" />
        {value > 0 && <circle
          cx="27"
          cy="27"
          r={r}
          fill="none"
          stroke={done ? "#4CC38A" : color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * c} ${c}`}
          className="transition-[stroke-dasharray] duration-700"
        />}
      </svg>
      {done ? (
        <svg viewBox="0 0 24 24" className="size-5 text-[#4CC38A]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      ) : (
        <span className="text-[11px] font-bold text-[#1F1D36]">{Math.round(value).toLocaleString("fa-IR")}٪</span>
      )}
    </span>
  );
}

export type NeoSelectOption = { value: string; label: string };

export function NeoSelect({
  value,
  onChange,
  options,
  title,
  placeholder = "انتخاب کن",
  disabled,
  action,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: NeoSelectOption[];
  title: string;
  placeholder?: string;
  disabled?: boolean;
  action?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={
          action
            ? `flex h-10 flex-1 items-center justify-between gap-2 rounded-2xl bg-[#F7F6FE] px-3 text-sm font-semibold text-[#5B4FD6] transition active:scale-[0.98] disabled:opacity-40 ${className ?? ""}`
            : `${inputClass} flex items-center justify-between gap-2 text-right ${className ?? ""}`
        }
      >
        <span className="min-w-0 truncate">{action ? placeholder : (selected?.label ?? placeholder)}</span>
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 opacity-70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title} elevated>
        <ul className="space-y-2 pb-1">
          {options.map((o) => {
            const picked = !action && o.value === value;
            return (
              <li key={o.value}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-right text-sm font-semibold transition active:scale-[0.99] ${
                    picked ? "neo-accent-surface text-[#5B4FD6]" : "neo-flat text-[#1F1D36] active:neo-inset-sm"
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {picked ? (
                    <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-[#7B6CF6]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  ) : (
                    <span className="size-5 shrink-0" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}

export function ConfirmSheet({
  open,
  onClose,
  title,
  message,
  confirmLabel = "بله، حذف شود",
  cancelLabel = "انصراف",
  busy,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="mb-6 text-sm leading-7 text-[#6E6B8A]">{message}</p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="neo-inset h-12 flex-1 rounded-2xl text-sm font-bold text-[#1F1D36] transition active:scale-[0.98] disabled:opacity-40"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onConfirm()}
          className="h-12 flex-1 rounded-2xl bg-[#FDECEC] text-sm font-bold text-[#E5484D] shadow-[4px_4px_8px_var(--neo-shadow-dark),-2px_-2px_6px_var(--neo-shadow-light)] transition active:scale-[0.98] disabled:opacity-40"
        >
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  elevated,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  elevated?: boolean;
}) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => setMounted(false), 320);
    return () => clearTimeout(t);
  }, [open]);

  if (!mounted) return null;
  return (
    <div className={`absolute inset-0 ${elevated ? "z-50" : "z-40"}`}>
      <button
        type="button"
        aria-label="بستن"
        onClick={onClose}
        className={`absolute inset-0 bg-[#1F1D36]/35 transition-opacity duration-300 ${open ? "sheet-fade-in" : "opacity-0"}`}
      />
      <div
        className={`neo-bg absolute inset-x-0 bottom-0 max-h-[88%] overflow-y-auto rounded-t-[32px] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_24px_var(--neo-shadow-dark)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "sheet-slide-in" : "translate-y-full"
          }`}
      >
        <div className="neo-inset-sm mx-auto mb-4 h-1.5 w-11 rounded-full" />
        <h2 className="mb-4 text-lg font-bold text-[#1F1D36]">{title}</h2>
        {children}
      </div>
    </div>
  );
}
