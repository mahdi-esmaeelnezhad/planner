"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/lib/api";
import { persianDigitInput, persianDigitsInText, toLatinDigits } from "@/lib/time";

const inputClass =
  "neo-inset h-12 w-full rounded-2xl border border-transparent px-4 text-center text-base font-medium text-[#0B1340] outline-none focus:ring-2 focus:ring-[#1A255E]/30 disabled:opacity-50";

type Mode = "login" | "register";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit =
    Boolean(phone && password) &&
    (mode === "login" || (firstName.trim() !== "" && lastName.trim() !== ""));

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "خطای غیرمنتظره");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    run(async () => {
      if (mode === "login") {
        await api("/api/auth/login", {
          method: "POST",
          body: {
            phone: toLatinDigits(phone).replace(/\s/g, ""),
            password: toLatinDigits(password),
          },
        });
      } else {
        await api("/api/auth/register", {
          method: "POST",
          body: {
            phone: toLatinDigits(phone).replace(/\s/g, ""),
            password: toLatinDigits(password),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
          },
        });
      }
      router.replace("/app");
    });
  }

  function continueAsGuest() {
    run(async () => {
      await api("/api/auth/guest", { method: "POST" });
      router.replace("/app");
    });
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-extrabold text-[#0B1340]">
          {mode === "login" ? "ورود به Aster" : "ثبت‌نام در Aster"}
        </h2>
        <p className="text-sm font-medium text-[#4A5578]">
          {mode === "login" ? "شماره موبایل و رمز عبور را وارد کن" : "نام، شماره و رمز عبور را وارد کن"}
        </p>
      </div>

      <form className="space-y-3" onSubmit={onSubmit}>
        {mode === "register" && (
          <>
            <input
              type="text"
              autoComplete="given-name"
              placeholder="نام"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              autoComplete="family-name"
              placeholder="نام خانوادگی"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={inputClass}
            />
          </>
        )}
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="۰۹۱۲ ۰۰۰ ۰۰۰۰"
          value={phone}
          onChange={(e) => setPhone(persianDigitInput(e.target.value, { spaces: true }))}
          className={inputClass}
          dir="ltr"
        />
        <input
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="رمز عبور"
          value={password}
          onChange={(e) => setPassword(persianDigitsInText(e.target.value))}
          className={inputClass}
          dir="ltr"
        />
        {error && <p className="text-center text-sm font-medium text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy || !canSubmit}
          className="neo-primary h-12 w-full rounded-2xl text-base font-bold transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {mode === "login" ? "ورود" : "ثبت‌نام"}
        </button>
      </form>

      <button
        type="button"
        disabled={busy}
        className="w-full text-center text-sm font-semibold text-[#0B1340]/80 disabled:opacity-60"
        onClick={() => switchMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login" ? "ثبت‌نام" : "ورود"}
      </button>

      <button
        type="button"
        disabled={busy}
        className="w-full text-center text-sm font-semibold text-[#0B1340]/80 disabled:opacity-60"
        onClick={continueAsGuest}
      >
        ادامه بدون حساب
      </button>
    </div>
  );
}