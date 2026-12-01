"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/api";
import { addDays, formatShort, jalaliLabel, weekDays } from "@/lib/time";
import { useSessions, useTasks } from "./data";
import { HistoryPanel, ManualSessionForm } from "./history-panel";
import { ReportPanel } from "./report-panel";
import { AddTaskForm, TaskList } from "./tasks";
import { LiveClock, useTimer, type Timer } from "./timer-card";
import type { Task, Totals } from "./types";
import { AppAmbient, NavFabHalo, ProgressFill, SectionAccent, SparkleBurst, StudyingRipple } from "./decor";
import { cardShadow, ErrorText, Illustration, primaryButton, RoundButton, SectionTitle, Sheet, SubjectInput, TabHeader, type IllustrationName } from "./ui";

type Tab = "home" | "plan" | "report" | "history";
type SheetKind = "menu" | "start" | "task" | "session";
type Stats = { today: string; todayTotal: Totals; weekTotal: Totals; firstName: string | null };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tehran", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  if (h < 5) return "شب بخیر";
  if (h < 12) return "صبح بخیر";
  if (h < 17) return "ظهر بخیر";
  return "عصر بخیر";
}

function studiedBySubject(list: { subject: string; netMs: number | null }[] | null) {
  const map = new Map<string, number>();
  for (const s of list ?? []) map.set(s.subject, (map.get(s.subject) ?? 0) + (s.netMs ?? 0));
  return map;
}

function FocusCard({ timer, tasks, onStart }: { timer: Timer; tasks: Task[] | null; onStart: () => void }) {
  const { session } = timer;

  if (session) {
    const paused = session.status === "paused";
    return (
      <section className="neo-accent-surface relative overflow-hidden rounded-[30px] p-5 text-[#1F1D36]">
        <StudyingRipple active={!paused} />
        <span className="neo-inset-sm absolute -left-10 -top-12 size-44 rounded-full opacity-60" />
        <Illustration name="timer-clock" className={`absolute left-4 top-5 w-[24%] ${paused ? "opacity-80" : "float-soft"}`} />
        <div className="relative">
          <span className="neo-inset-sm inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[#5B4FD6]">
            <span className={`size-1.5 rounded-full ${paused ? "bg-[#E8833A]" : "animate-pulse bg-[#3FB884]"}`} />
            {paused ? "متوقف شده" : "در حال مطالعه"}
          </span>
          <h2 className="mt-2 text-[22px] font-bold text-[#4a3fc9]">{session.subject}</h2>
          <LiveClock session={session} clockOffset={timer.clockOffset} className="mt-3 block text-right text-[40px] font-medium leading-none tracking-wide text-[#1F1D36]" />
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              disabled={timer.busy}
              onClick={() => timer.act("finish")}
              className="neo-primary h-11 flex-1 rounded-full text-sm font-bold transition active:scale-95 disabled:opacity-60"
            >
              پایان جلسه
            </button>
            <button
              type="button"
              disabled={timer.busy}
              onClick={() => timer.act(paused ? "resume" : "pause")}
              className="neo-raised-sm h-11 flex-1 rounded-full text-sm font-bold text-[#5B4FD6] transition active:scale-95 disabled:opacity-60"
            >
              {paused ? "ادامه" : "استراحت"}
            </button>
          </div>
          {timer.error && <p className="mt-2 text-xs font-medium text-[#E5484D]">{timer.error}</p>}
        </div>
      </section>
    );
  }

  const total = tasks?.length ?? 0;
  const done = tasks?.filter((t) => t.done).length ?? 0;
  const focus = tasks?.find((t) => !t.done);
  const allDone = total > 0 && done === total;
  return (
    <section className="neo-accent-surface relative min-h-[196px] overflow-hidden rounded-[30px] p-5 text-[#1F1D36]">
      {allDone && <SparkleBurst className="right-2 top-3 w-[38%]" />}
      <span className="neo-inset-sm absolute -right-12 -top-10 size-36 rounded-full opacity-35" />
      <span className="neo-inset-sm absolute -bottom-16 -left-8 size-48 rounded-full opacity-50" />
      <Illustration name="focus-books" priority className="float-soft absolute bottom-7 left-2 w-[36%]" />
      <div className="relative me-auto w-[62%] min-w-0 text-right">
        <h2 className="whitespace-nowrap text-[20px] font-bold text-[#4a3fc9]">{focus ? (focus.subject ?? focus.title) : total ? "همه رو تموم کردی!" : "امروز چی می‌خونی؟"}</h2>
        <p className="mt-2 text-xs leading-5 text-[#6E6B8A] line-clamp-2">
          {total
            ? `تمرکز امروز: ${done.toLocaleString("fa-IR")} از ${total.toLocaleString("fa-IR")} تکلیف انجام شده`
            : "یه درس انتخاب کن و تایمر رو روشن کن"}
        </p>
        <div className="neo-inset-sm mt-3 h-[7px] overflow-hidden rounded-full">
          <ProgressFill
            widthPct={total ? (done / total) * 100 : 0}
            className="bg-gradient-to-r from-[#8F83F3] to-[#6E5FE6]"
          />
        </div>
        <button
          type="button"
          disabled={!timer.loaded}
          onClick={onStart}
          className="neo-primary mt-5 h-12 rounded-full px-6 text-sm font-bold transition active:scale-95 disabled:opacity-50"
        >
          شروع مطالعه
        </button>
      </div>
    </section>
  );
}

function WeekSummaryCard({ weekTotal, onOpen }: { weekTotal: Totals; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className={`flex w-full items-center gap-3 p-3 text-right ${cardShadow}`}>
      <span className="neo-inset-sm relative size-[76px] shrink-0 overflow-hidden rounded-full">
        <Image src="/aster/boy-hero-trim-purple.png" alt="" width={875} height={829} className="absolute -bottom-1 left-1/2 w-[118%] max-w-none -translate-x-1/2" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-[#1F1D36]">مطالعه‌ی این هفته</span>
        <span className="mt-1 block text-xs leading-5 text-[#8B89A6]">
          تا الان <b className="font-bold text-[#7B6CF6]">{formatShort(weekTotal.netMs)}</b> درس خوندی
          {weekTotal.manualMs > 0 && <span className="block text-[11px]">{formatShort(weekTotal.manualMs)} از این زمان خوداظهاری است</span>}
        </span>
      </span>
      <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-[#1F1D36]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m15 6-6 6 6 6" />
      </svg>
    </button>
  );
}

function SheetOption({ name, title, text, onClick }: { name: IllustrationName; title: string; text: string; tone?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="neo-raised-sm flex w-full items-center gap-3 rounded-[24px] p-3 text-right transition active:scale-[0.98]">
      <Illustration name={name} className="h-16 w-16 shrink-0" />
      <span className="flex-1">
        <span className="block text-[15px] font-bold text-[#1F1D36]">{title}</span>
        <span className="mt-0.5 block text-xs text-[#6E6B8A]">{text}</span>
      </span>
    </button>
  );
}

function StartForm({ timer, initial, onDone }: { timer: Timer; initial: string; onDone: () => void }) {
  const [subject, setSubject] = useState(initial);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await timer.start(subject)) onDone();
      }}
      className="space-y-3"
    >
      <SubjectInput value={subject} onChange={setSubject} />
      <p className="text-[11px] leading-5 text-[#8B89A6]">زمان جلسه رو سرور حساب می‌کنه؛ اگه اپ رو ببندی، تایمر ادامه پیدا می‌کنه.</p>
      <button type="submit" disabled={timer.busy || !subject.trim()} className={`${primaryButton} w-full`}>
        شروع تایمر
      </button>
      <ErrorText error={timer.error} />
    </form>
  );
}

function NavIcon({ tab }: { tab: Tab }) {
  const p = { viewBox: "0 0 24 24", className: "size-[26px]", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (tab === "home") return <svg {...p}><path d="M5 10.2 12 4.5l7 5.7V18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7.8Z" /><path d="M9.5 16.5c1.5 1 3.5 1 5 0" /></svg>;
  if (tab === "plan") return <svg {...p}><rect x="4" y="5" width="16" height="15" rx="3.5" /><path d="M8.5 3.5v3M15.5 3.5v3M4 10h16" /><circle cx="9" cy="14" r=".6" fill="currentColor" /><circle cx="12" cy="14" r=".6" fill="currentColor" /><circle cx="15" cy="14" r=".6" fill="currentColor" /><circle cx="9" cy="17" r=".6" fill="currentColor" /><circle cx="12" cy="17" r=".6" fill="currentColor" /></svg>;
  if (tab === "report") return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5V12l6 6" /></svg>;
  return <svg {...p}><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" /><path d="M4.5 4.5V9H9M12 8v4l2.5 2" /></svg>;
}

function NavButton({ tab, label, active, onClick }: { tab: Tab; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-full flex-1 flex-col items-center justify-center gap-1 text-[12px] font-medium transition-colors ${active ? "text-[#7B6CF6]" : "text-[#8B89A6]"}`}
    >
      <NavIcon tab={tab} />
      {label}
    </button>
  );
}

function TabBody({ children }: { children: ReactNode }) {
  return <div className="tab-in relative z-[1] space-y-5">{children}</div>;
}

export function StudyApp() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("home");
  const [stats, setStats] = useState<Stats | null>(null);
  const [hello, setHello] = useState("");
  const [version, setVersion] = useState(0);
  const [planDay, setPlanDay] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetView, setSheetView] = useState<SheetKind>("menu");

  useEffect(() => {
    let cancelled = false;
    api<Stats>("/api/stats")
      .then((s) => {
        if (cancelled) return;
        setStats(s);
        setHello(greeting());
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) router.replace("/");
      });
    return () => {
      cancelled = true;
    };
  }, [router, version]);

  const changed = useCallback(() => setVersion((v) => v + 1), []);
  const timer = useTimer(changed);

  const today = stats?.today ?? "";
  const selectedDay = planDay ?? today;
  const week = selectedDay ? weekDays(selectedDay) : [];
  const todayTasks = useTasks(today, today, version);
  const todaySessions = useSessions(today, today, version);
  const weekTasks = useTasks(week[0] ?? "", week[6] ?? "", version);
  const studiedToday = studiedBySubject(todaySessions.sessions);
  const focusSubject = todayTasks.tasks?.find((t) => !t.done)?.subject ?? "";

  function openSheet(view: SheetKind) {
    setSheetView(view);
    setSheetOpen(true);
  }

  function afterSheet() {
    setSheetOpen(false);
    changed();
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => { });
    router.replace("/");
  }

  const goHome = () => setTab("home");
  const planTasks = weekTasks.tasks?.filter((t) => t.day === selectedDay) ?? null;
  const weekDone = weekTasks.tasks?.filter((t) => t.done).length ?? 0;
  const weekCount = weekTasks.tasks?.length ?? 0;

  return (
    <div className="neo-bg fixed inset-0 flex items-center justify-center bg-[var(--neo-bg)]">
      <div className="neo-raised relative flex h-dvh w-full flex-col overflow-hidden sm:h-[min(100dvh,780px)] sm:w-[360px] sm:rounded-[44px]">
        <main className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-32 pt-[max(1.25rem,env(safe-area-inset-top))] [scrollbar-width:none]">
          <AppAmbient />
          {!stats ? (
            <div className="relative z-[1] space-y-4 pt-16">
              <div className="neo-inset h-48 animate-pulse rounded-[30px]" />
              <div className="neo-inset h-20 animate-pulse rounded-[26px]" />
              <div className="neo-inset h-20 animate-pulse rounded-[26px]" />
            </div>
          ) : tab === "home" ? (
            <TabBody key="home">
              <header className="flex items-center gap-3">
                <span className="neo-raised-sm grid size-[54px] shrink-0 place-items-center rounded-full">
                  <Image src="/aster/mark.svg" alt="Aster" width={40} height={40} unoptimized />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-[#6E6B8A]">
                    {hello ? (stats.firstName ? `${hello}، ${stats.firstName}` : `${hello}!`) : "\u00a0"}
                  </p>
                  <p className="truncate text-xl font-bold text-[#1F1D36]">{jalaliLabel(today, { weekday: "long", day: "numeric", month: "long" })}</p>
                </div>
                <RoundButton label="خروج" onClick={logout}>
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
                  </svg>
                </RoundButton>
              </header>

              <FocusCard timer={timer} tasks={todayTasks.tasks} onStart={() => openSheet("start")} />

              <div className="space-y-1 px-1">
                <SectionTitle
                  title="برنامه‌ی امروز"
                  action={
                    <button type="button" onClick={() => setTab("plan")} className="text-sm font-medium text-[#1F1D36]">
                      همه
                    </button>
                  }
                />
                <div className="flex justify-start">
                  <SectionAccent />
                </div>
              </div>
              <TaskList
                tasks={todayTasks.tasks}
                error={todayTasks.error}
                studied={studiedToday}
                moveTargets={weekDays(today).filter((d) => d > today)}
                onChanged={changed}
                emptyText="برای امروز برنامه‌ای نریختی. با دکمه‌ی + یه تکلیف اضافه کن."
              />

              <WeekSummaryCard weekTotal={stats.weekTotal} onOpen={() => setTab("report")} />
            </TabBody>
          ) : tab === "plan" ? (
            <TabBody key="plan">
              <TabHeader
                title="برنامه"
                onBack={goHome}
                action={
                  <RoundButton label="امروز" onClick={() => setPlanDay(null)}>
                    <span className="text-xs font-bold">امروز</span>
                  </RoundButton>
                }
              />

              <section className="neo-tint-blue relative h-[136px] overflow-hidden rounded-[28px] p-5 text-[#1F1D36]">
                <span className="neo-inset-sm absolute -bottom-14 left-4 size-40 rounded-full opacity-40" />
                <Illustration name="plan-calendar" className="float-soft absolute -bottom-1 left-2 w-[36%]" />
                <div className="relative w-[58%]">
                  <p className="text-xs font-medium text-[#4A8FEA]">{jalaliLabel(week[0], { day: "numeric", month: "long" })} تا {jalaliLabel(week[6], { day: "numeric", month: "long" })}</p>
                  <p className="mt-1 text-[22px] font-black leading-tight text-[#2d6eb8]">{weekCount.toLocaleString("fa-IR")} تکلیف</p>
                  <p className="mt-1 text-xs text-[#6E6B8A]">{weekDone.toLocaleString("fa-IR")} تا انجام شده</p>
                  <div className="neo-inset-sm mt-2 h-[6px] overflow-hidden rounded-full">
                    <ProgressFill widthPct={weekCount ? (weekDone / weekCount) * 100 : 0} className="bg-[#4A8FEA]" />
                  </div>
                </div>
              </section>

              <div className="flex items-center gap-1.5">
                <button type="button" aria-label="هفته‌ی قبل" onClick={() => setPlanDay(addDays(week[0], -7))} className="grid h-[68px] w-6 shrink-0 place-items-center text-lg text-[#8B89A6]">
                  ›
                </button>
                <div className="grid flex-1 grid-cols-7 gap-1.5">
                  {week.map((d) => {
                    const active = d === selectedDay;
                    const has = weekTasks.tasks?.some((t) => t.day === d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPlanDay(d)}
                        className={`relative flex h-[68px] flex-col items-center justify-center rounded-[18px] transition ${active ? "neo-primary text-white" : "neo-raised-sm text-[#1F1D36]"
                          }`}
                      >
                        <span className={`text-[11px] ${active ? "text-white/80" : "text-[#8B89A6]"}`}>{jalaliLabel(d, { weekday: "narrow" })}</span>
                        <span className="mt-0.5 text-base font-bold">{jalaliLabel(d, { day: "numeric" })}</span>
                        {(has || d === today) && (
                          <span className={`absolute bottom-1.5 size-1 rounded-full ${active ? "bg-white" : d === today ? "bg-[#FF8A65]" : "bg-[#7B6CF6]"}`} />
                        )}
                      </button>
                    );
                  })}
                </div>
                <button type="button" aria-label="هفته‌ی بعد" onClick={() => setPlanDay(addDays(week[0], 7))} className="grid h-[68px] w-6 shrink-0 place-items-center text-lg text-[#8B89A6]">
                  ‹
                </button>
              </div>

              <SectionTitle
                title={selectedDay === today ? "امروز" : jalaliLabel(selectedDay, { weekday: "long", day: "numeric", month: "long" })}
                action={
                  selectedDay >= today && (
                    <button type="button" onClick={() => openSheet("task")} className="neo-raised-sm rounded-full px-3 py-1.5 text-sm font-semibold text-[#7B6CF6]">
                      + افزودن
                    </button>
                  )
                }
              />
              <TaskList
                tasks={planTasks}
                error={weekTasks.error}
                studied={selectedDay === today ? studiedToday : new Map()}
                moveTargets={[...week, ...weekDays(addDays(week[0], 7))].filter((d) => d >= today)}
                onChanged={changed}
              />
            </TabBody>
          ) : tab === "report" ? (
            <TabBody key="report">
              <ReportPanel today={today} version={version} onBack={goHome} />
            </TabBody>
          ) : (
            <TabBody key="history">
              <HistoryPanel today={today} version={version} onChanged={changed} onBack={goHome} />
            </TabBody>
          )}
        </main>

        <nav className="neo-nav absolute inset-x-0 bottom-0 z-30">
          <div className="relative flex h-[84px] items-stretch pb-[env(safe-area-inset-bottom)]">
            <div className="neo-bg flex flex-1 rounded-tr-[30px]">
              <NavButton tab="home" label="خانه" active={tab === "home"} onClick={() => setTab("home")} />
              <NavButton tab="plan" label="برنامه" active={tab === "plan"} onClick={() => setTab("plan")} />
            </div>
            <svg viewBox="0 0 96 84" className="h-[84px] w-24 shrink-0" preserveAspectRatio="none" aria-hidden>
              <path d="M0 0 C14 0 16 6 19 14 C25 30 35 40 48 40 C61 40 71 30 77 14 C80 6 82 0 96 0 V84 H0 Z" fill="var(--neo-surface)" />
            </svg>
            <div className="neo-bg flex flex-1 rounded-tl-[30px]">
              <NavButton tab="report" label="گزارش" active={tab === "report"} onClick={() => setTab("report")} />
              <NavButton tab="history" label="تاریخچه" active={tab === "history"} onClick={() => setTab("history")} />
            </div>
            <button
              type="button"
              aria-label="افزودن"
              disabled={!stats}
              onClick={() => openSheet("menu")}
              className="neo-primary absolute left-1/2 top-0 grid size-[66px] -translate-x-1/2 -translate-y-[38%] place-items-center rounded-full transition active:scale-95"
            >
              {stats ? <NavFabHalo /> : null}
              <span className="relative grid size-7 place-items-center rounded-full border-2 border-white">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
                  <path d="M12 6v12M6 12h12" />
                </svg>
              </span>
            </button>
          </div>
        </nav>

        <Sheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={
            sheetView === "start" ? "شروع جلسه‌ی مطالعه" : sheetView === "task" ? "افزودن تکلیف" : sheetView === "session" ? "ثبت دستی جلسه" : "چی کار کنیم؟"
          }
        >
          {sheetView === "menu" && (
            <div className="space-y-2.5">
              {!timer.session && (
                <SheetOption name="timer-clock" tone="#EFECFE" title="شروع تایمر" text="یه جلسه‌ی مطالعه‌ی جدید شروع کن" onClick={() => setSheetView("start")} />
              )}
              <SheetOption name="tasks-empty" tone="#E8F2FE" title="افزودن تکلیف" text="برای امروز یا روزهای بعد برنامه بریز" onClick={() => setSheetView("task")} />
              <SheetOption name="history-notebook" tone="#E5F6EE" title="ثبت دستی جلسه" text="مطالعه‌ای که بدون تایمر انجام دادی (تا ۷ روز قبل)" onClick={() => setSheetView("session")} />
            </div>
          )}
          {sheetView === "start" && (
            <StartForm
              timer={timer}
              initial={focusSubject}
              onDone={() => {
                setSheetOpen(false);
                setSheetView("menu");
                setTab("home");
              }}
            />
          )}
          {sheetView === "task" && today && (
            <AddTaskForm
              days={Array.from({ length: 14 }, (_, i) => addDays(today, i))}
              defaultDay={tab === "plan" && selectedDay >= today && selectedDay <= addDays(today, 13) ? selectedDay : today}
              onDone={afterSheet}
            />
          )}
          {sheetView === "session" && today && <ManualSessionForm today={today} onDone={afterSheet} />}
        </Sheet>
      </div>
    </div>
  );
}
