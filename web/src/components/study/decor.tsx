"use client";


/** Soft neumorphic orbs behind scroll content — no new palette colors. */
export function AppAmbient() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <span className="neo-inset-sm orb-drift absolute -right-16 top-[12%] size-56 rounded-full opacity-[0.22]" />
      <span className="neo-inset-sm orb-drift orb-drift-delay absolute -left-20 top-[38%] size-72 rounded-full opacity-[0.16]" />
      <span className="neo-inset-sm orb-drift absolute -right-10 bottom-[28%] size-40 rounded-full opacity-[0.2]" style={{ animationDelay: "-5s" }} />
      <svg className="absolute inset-0 h-full w-full opacity-[0.045]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="neo-dot-grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="1" fill="var(--neo-shadow-dark)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#neo-dot-grid)" />
      </svg>
    </div>
  );
}

export function SparkleBurst({ className }: { className?: string }) {
  const stars = [
    { x: 12, y: 18, s: 10, d: "0s" },
    { x: 78, y: 12, s: 8, d: "0.4s" },
    { x: 88, y: 42, s: 7, d: "0.9s" },
    { x: 22, y: 52, s: 6, d: "1.2s" },
    { x: 62, y: 28, s: 9, d: "0.6s" },
  ];
  return (
    <svg viewBox="0 0 100 60" className={`pointer-events-none absolute text-[#7B6CF6] ${className ?? ""}`} aria-hidden>
      {stars.map((st, i) => (
        <path
          key={i}
          d="M0-3 L0.9-0.9 L3 0 L0.9 0.9 L0 3 L-0.9 0.9 L-3 0 L-0.9-0.9 Z"
          transform={`translate(${st.x} ${st.y}) scale(${st.s / 10})`}
          fill="currentColor"
          className="sparkle-twinkle"
          style={{ animationDelay: st.d }}
        />
      ))}
    </svg>
  );
}

export function ProgressFill({ widthPct, className }: { widthPct: number; className?: string }) {
  return (
    <div
      className={`progress-shine relative h-full rounded-full transition-[width] duration-700 ${className ?? ""}`}
      style={{ width: `${widthPct}%` }}
    />
  );
}

export function SectionAccent() {
  return (
    <svg viewBox="0 0 120 6" className="pointer-events-none h-1.5 w-16 text-[#7B6CF6]/35" aria-hidden>
      <path
        d="M0 3 Q15 0 30 3 T60 3 T90 3 T120 3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function StudyingRipple({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[30px]" aria-hidden>
      <span className="study-ripple absolute left-[18%] top-[22%] size-24 rounded-full border border-[#7B6CF6]/20" />
      <span className="study-ripple study-ripple-delay absolute left-[18%] top-[22%] size-24 rounded-full border border-[#7B6CF6]/15" />
    </span>
  );
}

export function NavFabHalo() {
  return (
    <span
      className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#7B6CF6]/25 fab-halo"
      aria-hidden
    />
  );
}

export function listRevealStyle(index: number): { animationDelay: string } {
  return { animationDelay: `${Math.min(index, 8) * 45}ms` };
}