import type { ReactNode } from "react";

export function VoucherTicket({
  headline,
  subtitle,
  children,
}: {
  headline: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative mx-auto w-[90%]">
      <span className="pointer-events-none absolute -left-1 top-2 text-sm text-portal-yellow">✦</span>
      <span className="pointer-events-none absolute -right-0.5 top-6 text-xs text-white/80">✦</span>

      <div className="relative overflow-visible">
        <div className="relative flex min-h-[6.5rem] flex-col items-center justify-center bg-linear-to-b from-[#fff4a8] via-[#f9c32a] to-[#e8a61a] px-4 py-3 text-center shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35)] [clip-path:polygon(12px_0,calc(100%-12px)_0,100%_12px,100%_calc(100%-12px),calc(100%-12px)_100%,12px_100%,0_calc(100%-12px),0_12px)]">
          <div className="pointer-events-none absolute inset-x-3 inset-y-2 rounded-sm border border-dashed border-[#c98a00]/55" />
          <p className="relative font-extrabold leading-none tracking-tight text-portal" style={{ fontSize: headline.length > 12 ? "1.5rem" : "1.9rem" }}>
            {headline}
          </p>
          <p className="relative mt-1 text-[11px] font-semibold text-portal-ink/80">{subtitle}</p>
          {children}
        </div>
        <span className="pointer-events-none absolute -top-3 right-7 rotate-[18deg] text-[2.15rem] leading-none drop-shadow-md">
          🎀
        </span>
        <span className="pointer-events-none absolute left-0 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3d1f7a]" />
        <span className="pointer-events-none absolute right-0 top-1/2 h-5 w-5 translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3d1f7a]" />
      </div>
    </div>
  );
}