import { CARD_KINDS, type CardKind, type CardPool } from "@/lib/data";

export function RewardCard({
  kind,
  reward,
  pool,
  size = "md",
}: {
  kind: CardKind;
  reward: string;
  pool?: CardPool;
  size?: "sm" | "md" | "lg";
}) {
  const meta = CARD_KINDS[kind];
  const sizes = {
    sm: "h-20 w-32 p-2.5 text-sm",
    md: "h-28 w-44 p-3 text-base",
    lg: "h-[148px] w-[240px] p-4 text-xl",
  };

  return (
    <div className={`relative flex shrink-0 flex-col justify-between overflow-hidden rounded-xl bg-linear-to-br text-white shadow-sm ${meta.gradient} ${sizes[size]}`}>
      <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/15" />
      <div className="absolute -bottom-8 -left-4 h-16 w-16 rounded-full bg-white/10" />
      <span className="relative text-[10px] font-semibold uppercase tracking-wider opacity-90">
        {pool === "DEDICATED" ? "Dedicated" : pool === "GENERAL" ? "General pool" : "FunFlaze"}
      </span>
      <span className="relative font-bold leading-tight">{reward || meta.label}</span>
      <span className="relative text-[10px] opacity-80">{meta.label}</span>
    </div>
  );
}
