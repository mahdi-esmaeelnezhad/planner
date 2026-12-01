import Image from "next/image";

export function AsterLogo() {
  return (
    <div dir="ltr" aria-label="Aster" className="flex items-center gap-2.5">
      <Image src="/aster/mark.svg" alt="" width={34} height={34} className="rounded-[9px]" unoptimized />
      <div className="flex items-center gap-[0.42em] font-[family-name:var(--font-jost)] text-[1.35rem] leading-none text-[#0B1340]">
        <svg className="h-[0.72em] w-[0.8em]" viewBox="0 0 20 18" fill="none" aria-hidden>
          <path d="M1.5 17L10 1.5L18.5 17" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="miter" />
        </svg>
        <span aria-hidden className="tracking-[0.42em]">
          STER
        </span>
      </div>
    </div>
  );
}
