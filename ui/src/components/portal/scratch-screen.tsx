"use client";

import { useState, type ReactNode } from "react";
import { Gift, Hand, Smartphone } from "lucide-react";
import { WinReveal } from "@/components/portal/celebrate-burst";
import { ScratchCard } from "@/components/scratch-card";
import { voucherCopy, type CardBatch } from "@/lib/data";

export function ScratchScreen({
  batch,
  onReveal,
}: {
  batch: CardBatch | null;
  onReveal: () => void;
}) {
  const [celebrate, setCelebrate] = useState(false);
  const { isPrize, headline, subtitle, claimLabel } = voucherCopy(batch);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-linear-to-b from-[#5b2fa8] via-portal to-[#2a1060] text-white">
      {celebrate && (
        <WinReveal win={isPrize} headline={headline} subtitle={subtitle} claimLabel={claimLabel} onContinue={onReveal} />
      )}

      <div className="flex min-h-0 flex-1 flex-col px-3.5 pb-2 pt-2">
        <div className="shrink-0 px-1 pb-3 text-center">
          <h1 className="text-[1.7rem] font-extrabold leading-none tracking-tight">
            Your <span className="text-portal-yellow">Scratch Card</span>
          </h1>
          <p className="mt-2 text-[12px] leading-snug text-white/90">
            Scratch to see your reward.
            <br />
            It will be saved after <span className="font-extrabold text-portal-yellow">OTP verification</span>.
          </p>
          <p className="mt-1 text-[11px] font-semibold text-white/75">Valid for 48 hrs only</p>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center">
          <span className="pointer-events-none absolute left-2 top-2 text-portal-yellow">✦</span>
          <span className="pointer-events-none absolute right-4 top-8 text-sm text-white/80">✦</span>
          <span className="pointer-events-none absolute bottom-8 left-8 text-xs text-portal-yellow">✦</span>

          <div className="relative z-10 rounded-2xl bg-linear-to-b from-[#ffe566] via-[#f9c32a] to-[#d4920a] p-[5px] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.4)]">
            <div className="overflow-hidden rounded-[13px] bg-white">
              <ScratchCard onReveal={() => setCelebrate(true)}>
                <div className="flex h-full w-full flex-col items-center justify-center bg-linear-to-b from-[#fff4a8] via-[#f9c32a] to-[#e8a61a] px-4 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-portal/70">FunFlaze</p>
                  <p className="mt-1 text-[1.7rem] font-extrabold leading-none text-portal">{headline}</p>
                  <p className="mt-1.5 text-[11px] font-semibold text-portal-ink/80">
                    {subtitle}
                  </p>
                </div>
              </ScratchCard>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-1 left-1 text-[2.4rem] drop-shadow-md">🎁</div>
          <div className="pointer-events-none absolute bottom-2 right-1 text-[2.4rem] drop-shadow-md">🎁</div>
          <div className="pointer-events-none absolute bottom-0 h-8 w-[70%] rounded-[100%] bg-black/25 blur-md" />
        </div>

        <div className="relative z-10 mt-3 shrink-0 rounded-2xl bg-white px-3 py-3.5 text-portal-ink shadow-lg">
          <h2 className="text-center text-[15px] font-extrabold">How it Works?</h2>
          <div className="mt-3 flex items-start justify-between gap-1">
            <Step icon={<Hand size={18} />} label={"1. Scratch\nthe card"} />
            <span className="mt-3 text-portal/40">›</span>
            <Step icon={<Smartphone size={18} />} label={"2. Verify with\nOTP"} />
            <span className="mt-3 text-portal/40">›</span>
            <Step icon={<Gift size={18} />} label={"3. Get your\nreward"} />
          </div>
        </div>
      </div>

      <svg className="block h-6 w-full shrink-0" viewBox="0 0 375 24" preserveAspectRatio="none" aria-hidden>
        <path d="M0,12 C60,24 120,4 190,14 C260,24 320,6 375,16 L375,24 L0,24 Z" className="fill-portal-yellow" />
      </svg>
    </div>
  );
}

function Step({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-portal-soft text-portal">{icon}</span>
      <span className="whitespace-pre-line text-[10px] font-semibold leading-tight text-portal-ink">{label}</span>
    </div>
  );
}