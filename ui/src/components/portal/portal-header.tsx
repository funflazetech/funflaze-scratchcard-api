import Image from "next/image";
import { Store } from "lucide-react";

export function PortalHeader({ shopName }: { shopName: string }) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-2 bg-white px-3 pb-1.5 pt-2.5">
      <div className="flex min-w-0 items-center gap-1">
        <Image
          src="/images/funflaze-playworks-logo-nav.png"
          alt="FunFlaze Playworks"
          width={130}
          height={40}
          className="h-8 w-auto object-contain object-left"
          priority
        />
        <Image
          src="/images/flaze-mascot.png"
          alt=""
          width={32}
          height={32}
          className="h-8 w-8 shrink-0 object-contain"
          priority
        />
      </div>
      <div className="h-6 w-px shrink-0 bg-slate-200" />
      <div className="flex min-w-0 max-w-[40%] items-center gap-1 text-portal-ink">
        <Store size={14} className="shrink-0 text-portal" />
        <span className="truncate text-[11px] font-semibold">{shopName}</span>
      </div>
    </header>
  );
}