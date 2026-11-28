import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ShieldOff } from "lucide-react";
import { getRetailerByToken, retailers } from "@/lib/data";
import { ScanFlow } from "./scan-flow";

export function generateStaticParams() {
  return retailers.map((r) => ({ token: r.qrToken }));
}

export default function ScanPage({ params }: PageProps<"/s/[token]">) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-linear-to-b from-portal-soft via-[#f7f4fc] to-portal-cream/40 p-3">
      {/* Fixed phone shell: 375 × ~812 so it never stretches like a tablet */}
      <div className="flex h-[min(812px,calc(100dvh-1.5rem))] w-full max-w-[375px] flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[0_20px_40px_-12px_rgba(75,42,138,0.35)] ring-[5px] ring-portal">
        <Suspense fallback={<div className="flex flex-1 items-center justify-center text-sm text-portal/50">Loading…</div>}>
          <ScanContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function ScanContent({ params }: { params: PageProps<"/s/[token]">["params"] }) {
  const { token } = await params;
  const retailer = getRetailerByToken(token);
  if (!retailer) notFound();

  if (retailer.status !== "APPROVED") {
    return (
      <div className="portal flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
        <ShieldOff className="text-portal/40" size={40} />
        <h1 className="text-lg font-extrabold text-portal-ink">This QR code is not active</h1>
        <p className="text-sm text-slate-500">
          The store may be under review or temporarily paused. Please ask the shopkeeper or contact FunFlaze support.
        </p>
      </div>
    );
  }

  return <ScanFlow retailer={retailer} />;
}
