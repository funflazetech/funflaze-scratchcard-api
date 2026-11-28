import { ChevronRight, Gift } from "lucide-react";

export function HowVoucherPanel({
  onGet,
  onBack,
}: {
  onGet: () => void;
  onBack: () => void;
}) {
  return (
    <div className="relative -mx-3 -mb-3 mt-auto shrink-0 bg-linear-to-b from-white via-portal-cream to-[#ffe566] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-12px_24px_-16px_rgba(75,42,138,0.28)]">
      <button
        type="button"
        onClick={onGet}
        className="flex w-full items-center gap-2.5 rounded-2xl bg-white px-3 py-3.5 text-left shadow-sm ring-1 ring-portal-yellow/80 transition hover:bg-white"
      >
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-portal text-white shadow-md shadow-portal/30">
          <Gift size={22} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-extrabold leading-tight text-portal">Get Your Discount Voucher</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-portal-ink/70">Scratch &amp; unlock an exclusive discount now!</span>
        </span>
        <span className="inline-flex h-9 shrink-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-full bg-portal px-3.5 text-[11px] font-bold text-white shadow-sm">
          Get
          <ChevronRight size={14} />
        </span>
      </button>
      <button
        type="button"
        onClick={onBack}
        className="mt-2.5 w-full text-center text-[12px] font-bold text-portal"
      >
        ← Back home
      </button>
    </div>
  );
}