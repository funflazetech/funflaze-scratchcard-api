"use client";

import { Gamepad2, Percent, ShoppingCart } from "lucide-react";

export function PortalBottomNav({
  onWatch,
  onDiscount,
  onBuy,
}: {
  onWatch: () => void;
  onDiscount: () => void;
  onBuy: () => void;
}) {
  const item = "flex flex-1 flex-col items-center gap-0.5 px-1 py-1.5 text-portal transition hover:text-portal-deep";
  return (
    <nav className="flex w-full shrink-0 items-stretch overflow-hidden rounded-xl bg-portal-soft">
      <button type="button" onClick={onWatch} className={item}>
        <Gamepad2 size={15} />
        <span className="text-[9px] font-semibold">Watch & Learn</span>
      </button>
      <div className="w-px self-stretch bg-portal/15" />
      <button type="button" onClick={onDiscount} className={item}>
        <Percent size={15} />
        <span className="text-[9px] font-semibold">Get Discount</span>
      </button>
      <div className="w-px self-stretch bg-portal/15" />
      <button type="button" onClick={onBuy} className={item}>
        <ShoppingCart size={15} />
        <span className="text-[9px] font-semibold">Buy & Play</span>
      </button>
    </nav>
  );
}
