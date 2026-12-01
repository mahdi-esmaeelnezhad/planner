"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { AsterLogo } from "./aster-logo";
import { LoginForm } from "./login-form";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

function ChevronPair() {
  return (
    <svg
      className="chevron-rise h-[18px] w-[18px] text-white"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 10L11 3L18 10M4 19L11 12L18 19"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BottomWave() {
  return (
    <svg
      className="pointer-events-none absolute inset-x-0 bottom-0 block h-full w-full"
      viewBox="0 0 400 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        fill="#1A255E"
        d="M40 100 C110 100 140 6 200 6 C260 6 290 100 360 100 Z"
      />
    </svg>
  );
}

type DragSurface = "handle" | "sheet";

export function AsterWelcome() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragging = useRef(false);
  const startY = useRef(0);
  const surface = useRef<DragSurface>("handle");

  const openSheet = useCallback(() => {
    setSheetOpen(true);
    setDragOffset(0);
  }, []);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    setDragOffset(0);
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent, kind: DragSurface) => {
      if (kind === "handle" && sheetOpen) return;
      dragging.current = true;
      setIsDragging(true);
      surface.current = kind;
      startY.current = e.clientY;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [sheetOpen],
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent) => {
      if (!dragging.current) return;
      const dy = e.clientY - startY.current;

      if (surface.current === "handle" && !sheetOpen) {
        if (dy < 0) setDragOffset(Math.max(dy, -120));
        return;
      }

      if (surface.current === "sheet" && sheetOpen) {
        if (dy > 0) setDragOffset(Math.min(dy, 400));
      }
    },
    [sheetOpen],
  );

  const onPointerUp = useCallback(() => {
    if (!dragging.current) return;
    dragging.current = false;
    setIsDragging(false);

    if (surface.current === "handle" && !sheetOpen) {
      if (dragOffset < -48) openSheet();
      setDragOffset(0);
      return;
    }

    if (surface.current === "sheet" && sheetOpen) {
      if (dragOffset > 80) closeSheet();
      setDragOffset(0);
    }
  }, [dragOffset, openSheet, closeSheet, sheetOpen]);

  const router = useRouter();
  useEffect(() => {
    api<{ user: unknown }>("/api/me")
      .then((r) => {
        if (r.user) router.replace("/app");
      })
      .catch(() => { });
  }, [router]);

  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheetOpen]);

  const sheetTransform = sheetOpen
    ? `translateY(${Math.max(0, dragOffset)}px)`
    : `translateY(calc(100% + ${Math.min(0, dragOffset)}px))`;

  return (
    <div className="neo-bg fixed inset-0 flex items-center justify-center bg-[var(--neo-bg)]">
      <div className="neo-raised relative flex h-dvh w-full flex-col overflow-hidden sm:h-[min(100dvh,760px)] sm:w-[360px] sm:rounded-[2rem]">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_40%_at_100%_100%,#B8C4E0_0%,transparent_100%),linear-gradient(180deg,#E4E9F4_0%,#EEF1F8_45%,#F7F8FC_100%)]"
          aria-hidden
        />

        <header className="relative z-10 flex h-12 shrink-0 items-center px-5 pt-[max(1.5rem,env(safe-area-inset-top))]">
          <div className="absolute left-5 top-[max(1.5rem,env(safe-area-inset-top))]">
            <AsterLogo />
          </div>
        </header>

        <main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-2">
          <Image
            src="/aster/boy-hero-navy.png"
            alt=""
            width={875}
            height={829}
            sizes="(max-width: 639px) 96vw, 344px"
            className="h-auto max-h-[52dvh] w-[96%] shrink object-contain"
            priority
          />

          <div className="shrink-0 space-y-2.5 px-3 text-center">
            <h1 className="text-[clamp(1.75rem,8.4vw,2.2rem)] font-extrabold sm:text-[1.95rem] leading-[1.4] text-[#0B1340]">
              قدم‌های کوچک
              <br />
              ستاره‌های درخشان
            </h1>
            <p className="mx-auto text-[clamp(0.95rem,4.5vw,1.15rem)] font-medium sm:text-[1.05rem] leading-[1.8] text-[#4A5578]">
              برنامه بچین، جلسه ثبت کن، عادت بساز
              <br />
              و هر روز کمی جلوتر برو
            </p>
          </div>
        </main>

        <div className="relative z-10 mt-4 h-[3.25rem] w-full shrink-0">
          <BottomWave />
          <button
            type="button"
            aria-label="بالا بکش برای ورود"
            className="absolute bottom-0 left-1/2 h-full w-[45%] -translate-x-1/2 touch-pan-y select-none outline-none"
            onPointerDown={(e) => onPointerDown(e, "handle")}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={() => {
              if (!sheetOpen) openSheet();
            }}
          >
            <span className="absolute left-1/2 top-[30%] -translate-x-1/2">
              <ChevronPair />
            </span>
          </button>
        </div>

        <div
          role="presentation"
          className={`absolute inset-0 z-30 bg-[#0B1340]/40 transition-opacity duration-500 ${sheetOpen ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          onClick={closeSheet}
        />

        <div
          role="dialog"
          aria-modal={sheetOpen}
          aria-hidden={!sheetOpen}
          className={`neo-bg absolute inset-x-0 bottom-0 z-40 rounded-t-[1.75rem] px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_24px_var(--neo-shadow-dark)] ${isDragging ? "" : "transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
            } ${sheetOpen || dragOffset < 0 ? "pointer-events-auto" : "pointer-events-none"}`}
          style={{ transform: sheetTransform }}
        >
          <div
            className="neo-inset-sm mx-auto mb-6 h-1.5 w-12 cursor-grab rounded-full active:cursor-grabbing"
            onPointerDown={(e) => {
              if (!sheetOpen) return;
              onPointerDown(e, "sheet");
            }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />

          <LoginForm />
        </div>
      </div>
    </div>
  );
}
