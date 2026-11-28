const CONFETTI = [
  { left: "4%", delay: "0s", color: "#f9c32a", w: 10, h: 16 },
  { left: "12%", delay: "0.35s", color: "#ffffff", w: 8, h: 8 },
  { left: "20%", delay: "0.7s", color: "#ff6b9d", w: 9, h: 14 },
  { left: "28%", delay: "0.15s", color: "#7dd3fc", w: 7, h: 7 },
  { left: "36%", delay: "0.9s", color: "#f9c32a", w: 11, h: 11 },
  { left: "64%", delay: "0.25s", color: "#c4b5fd", w: 8, h: 13 },
  { left: "72%", delay: "0.55s", color: "#fb7185", w: 9, h: 9 },
  { left: "80%", delay: "0.05s", color: "#fde047", w: 10, h: 15 },
  { left: "88%", delay: "0.8s", color: "#34d399", w: 8, h: 8 },
  { left: "94%", delay: "0.4s", color: "#ffffff", w: 7, h: 12 },
  { left: "8%", delay: "1.1s", color: "#a78bfa", w: 6, h: 10 },
  { left: "76%", delay: "1.2s", color: "#f9c32a", w: 9, h: 9 },
];

export function WinReveal({
  win,
  headline,
  subtitle,
  claimLabel,
  onContinue,
}: {
  win: boolean;
  headline: string;
  subtitle: string;
  claimLabel: string;
  onContinue: () => void;
}) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center px-4">
      <div className="absolute inset-0 bg-[#1a0b3d]/85" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI.map((bit, i) => (
          <span
            key={i}
            className="portal-confetti-loop absolute top-[-12%] block"
            style={{
              left: bit.left,
              width: bit.w,
              height: bit.h,
              background: bit.color,
              borderRadius: bit.w === bit.h ? 999 : 2,
              animationDelay: bit.delay,
            }}
          />
        ))}
      </div>

      <div className="portal-yes-pop relative z-10 w-full max-w-[320px] rounded-3xl bg-white px-5 py-6 text-center shadow-[0_20px_40px_-12px_rgba(0,0,0,0.45)]">
        <p className="portal-emoji-bounce text-[2.75rem] leading-none">{win ? "🎉" : "🤞"}</p>
        <p className="mt-2 text-[2.4rem] font-black leading-none tracking-tight text-portal">
          {win ? "YES!" : "Nice try"}
        </p>
        <p className="mt-2 text-sm font-bold text-slate-500">{win ? "You unlocked" : "No voucher this round"}</p>
        <div className="mt-3 rounded-2xl bg-linear-to-b from-[#fff4a8] via-[#f9c32a] to-[#e8a61a] px-3 py-3.5 shadow-inner">
          <p className="text-[1.85rem] font-black leading-none text-portal">{headline}</p>
          {win && <p className="mt-1.5 text-[11px] font-semibold text-portal-ink/75">{subtitle} · 48 hrs only</p>}
        </div>
        <button
          type="button"
          onClick={onContinue}
          className="mt-5 w-full rounded-full bg-portal py-3 text-sm font-extrabold text-white shadow-md shadow-portal/30 transition hover:bg-portal-deep"
        >
          {claimLabel}
        </button>
      </div>
    </div>
  );
}