import Image from "next/image";
import type { ReactNode } from "react";

export function StepBanner({
  badge,
  title,
  subtitle,
  tone = "purple",
}: {
  badge?: string;
  title: ReactNode;
  subtitle?: string;
  tone?: "purple" | "cream";
}) {
  const shell =
    tone === "cream"
      ? "from-[#fff8d6] via-portal-cream to-[#ffe9a0] text-portal-ink"
      : "from-portal via-portal-deep to-[#2a1060] text-white";

  return (
    <section className={`relative mb-2.5 shrink-0 overflow-hidden rounded-2xl bg-linear-to-br ${shell} px-3 py-2.5 shadow-sm`}>
      <div className="relative z-10 max-w-[72%] pr-1">
        {badge && (
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[8px] font-extrabold tracking-wide ${
              tone === "cream" ? "bg-portal text-white" : "bg-portal-yellow text-portal-ink"
            }`}
          >
            {badge}
          </span>
        )}
        <h2 className="mt-1 text-base font-extrabold leading-tight tracking-tight">{title}</h2>
        {subtitle && (
          <p className={`mt-0.5 text-[10px] leading-snug ${tone === "cream" ? "text-portal-ink/70" : "text-white/80"}`}>
            {subtitle}
          </p>
        )}
      </div>
      <Image
        src="/images/flaze-mascot.png"
        alt=""
        width={72}
        height={72}
        className="pointer-events-none absolute -bottom-0.5 right-0 h-14 w-14 object-contain drop-shadow-md"
      />
    </section>
  );
}
