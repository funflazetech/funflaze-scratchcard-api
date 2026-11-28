"use client";

import { useState, type ReactNode } from "react";
import { CalendarDays, Check, CheckCircle2, Copy, Gamepad2, Play, ShoppingCart, Store } from "lucide-react";
import Image from "next/image";
import { QrCode } from "@/components/qr-code";
import { VoucherTicket } from "@/components/portal/voucher-ticket";
import { voucherCopy, type CardBatch, type Retailer } from "@/lib/data";

export function WonScreen({
  batch,
  code,
  retailer,
  onWatch,
  onExplore,
}: {
  batch: CardBatch | null;
  code: string;
  retailer: Retailer;
  onWatch: () => void;
  onExplore: () => void;
}) {
  const copy = voucherCopy(batch);
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  if (!copy.isPrize) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 bg-white px-6 text-center">
        <div className="grid h-12 w-12 place-items-center rounded-full bg-portal-soft text-portal">
          <CheckCircle2 size={22} />
        </div>
        <p className="text-sm font-extrabold text-portal">Better luck next time</p>
        <p className="text-xs text-slate-500">No voucher this round. Come back tomorrow.</p>
        <button
          type="button"
          onClick={onExplore}
          className="mt-2 inline-flex w-full items-center justify-center rounded-full bg-portal py-2.5 text-xs font-bold text-white"
        >
          Back home
        </button>
      </div>
    );
  }

  const validTill = new Date(Date.now() + 48 * 60 * 60 * 1000).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const qrValue = `FUNFLAZE|${code}|${retailer.id}|${batch?.reward ?? ""}`;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-linear-to-b from-[#5b2fa8] via-portal to-[#2a1060] text-white">
      <div className="flex min-h-0 flex-1 flex-col px-3.5 pb-2 pt-2">
        <div className="shrink-0 text-center">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-emerald-400 text-white shadow-md">
            <Check size={22} strokeWidth={3} />
          </div>
          <h1 className="mt-2 text-[1.55rem] font-black leading-none tracking-tight">
            Voucher <span className="text-portal-yellow">Claimed!</span>
          </h1>
          <p className="mt-1.5 text-[11px] leading-snug text-white/85">Your discount voucher has been successfully verified and saved.</p>
        </div>

        <div className="mt-3 shrink-0">
          <VoucherTicket headline={copy.headline} subtitle={copy.subtitle}>
            <div className="relative mt-2">
              <p className="text-[9px] font-bold uppercase tracking-wide text-portal-ink/55">Coupon Code</p>
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 shadow-sm">
                <span className="font-mono text-[13px] font-black tracking-wider text-portal">{code}</span>
                <button
                  type="button"
                  onClick={copyCode}
                  aria-label={copied ? "Copied" : "Copy coupon code"}
                  className="grid h-6 w-6 place-items-center rounded-full text-portal"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                </button>
              </div>
              {copied && <p className="mt-1 text-[10px] font-bold text-portal">Copied</p>}
            </div>
          </VoucherTicket>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1 text-center">
          <Perk icon={<CalendarDays size={15} />} label={`Valid Till\n${validTill}`} />
          <Perk icon={<Store size={15} />} label={`Use at\n${retailer.shopName}`} />
          <Perk icon={<Gamepad2 size={15} />} label={"On all\nFunFlaze Games"} />
        </div>

        <div className="mt-2 flex min-h-0 flex-1 items-center gap-1">
          <Image
            src="/images/flaze-mascot.png"
            alt=""
            width={96}
            height={96}
            className="h-[5.4rem] w-[4.5rem] shrink-0 object-contain object-bottom drop-shadow-md"
          />
          <div className="flex min-w-0 flex-1 justify-center">
            <div className="rounded-[1.2rem] bg-white p-2 shadow-[0_12px_28px_-12px_rgba(0,0,0,0.5)] ring-1 ring-black/5">
              <QrCode value={qrValue} size={152} fgColor="#0a0a0a" bgColor="#ffffff" level="M" />
            </div>
          </div>
          <div className="relative w-[5.5rem] shrink-0">
            <svg
              className="absolute -left-7 top-0 h-9 w-9 text-white"
              viewBox="0 0 40 40"
              fill="none"
              aria-hidden
            >
              <path
                d="M34 30C24 30 12 24 8 12"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M4 16L8 9L14 14"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-[11px] font-semibold leading-snug text-white/95">
              Show this code at the counter to get your discount.
            </p>
          </div>
        </div>

        <div className="mt-auto grid shrink-0 grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={onWatch}
            className="inline-flex items-center justify-center gap-1 rounded-full bg-white px-2 py-2.5 text-[11px] font-extrabold text-portal"
          >
            <Play size={13} fill="currentColor" />
            Watch More How to Play Videos
          </button>
          <button
            type="button"
            onClick={onExplore}
            className="inline-flex items-center justify-center gap-1 rounded-full bg-portal-deep px-2 py-2.5 text-[11px] font-extrabold text-white ring-1 ring-white/25"
          >
            <ShoppingCart size={13} />
            Explore FunFlaze Games
          </button>
        </div>
      </div>

      <svg className="block h-6 w-full shrink-0" viewBox="0 0 375 24" preserveAspectRatio="none" aria-hidden>
        <path d="M0,12 C60,24 120,4 190,14 C260,24 320,6 375,16 L375,24 L0,24 Z" className="fill-portal-yellow" />
      </svg>
    </div>
  );
}

function Perk({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 text-white">{icon}</span>
      <span className="whitespace-pre-line text-[9px] font-semibold leading-tight text-white/90">{label}</span>
    </div>
  );
}