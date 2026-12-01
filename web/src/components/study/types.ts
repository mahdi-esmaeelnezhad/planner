export type StudySession = {
  id: string;
  subject: string;
  source: "timer" | "manual";
  status: "running" | "paused" | "finished";
  startedAt: number;
  endedAt: number | null;
  netMs: number | null;
  pauseMs: number;
  openPauseAt: number | null;
  day: string;
};

export type Task = {
  id: string;
  title: string;
  subject: string | null;
  day: string;
  estimateMin: number | null;
  done: boolean;
};

export type Totals = { netMs: number; manualMs: number };
