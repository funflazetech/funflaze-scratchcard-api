import Link from "next/link";

export function Logo({ suffix }: { suffix?: string }) {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-linear-to-br from-sun to-accent text-sm font-bold text-white">
        F
      </span>
      <span className="text-sm font-semibold text-brand">
        FunFlaze <span className="font-normal text-slate-500">{suffix ?? "Scratch & Win"}</span>
      </span>
    </Link>
  );
}
