import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { Card, CardHeader, Stat } from "@/components/ui";
import { RewardCard } from "@/components/reward-card";
import { dedicatedFor, generalFor, getRetailer, remaining, retailers } from "@/lib/data";
import { formatDate, num, pct } from "@/lib/format";
import { RetailerActions } from "./retailer-actions";

export function generateStaticParams() {
  return retailers.map((r) => ({ id: r.id }));
}

export default function RetailerDetailPage({ params }: PageProps<"/admin/retailers/[id]">) {
  return (
    <>
      <Link href="/admin/retailers" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Retailers
      </Link>
      <Suspense fallback={<p className="text-sm text-slate-400">Loading retailer…</p>}>
        <RetailerDetail params={params} />
      </Suspense>
    </>
  );
}

async function RetailerDetail({ params }: { params: PageProps<"/admin/retailers/[id]">["params"] }) {
  const { id } = await params;
  const retailer = getRetailer(id);
  if (!retailer) notFound();

  const dedicated = dedicatedFor(retailer.id);
  const general = generalFor(retailer).filter((b) => b.status === "ACTIVE");
  const details = [
    ["Owner", retailer.owner],
    ["Phone", retailer.phone],
    ["Email", retailer.email],
    ["Retailer type", retailer.type],
    ["Address", `${retailer.address}, ${retailer.city} – ${retailer.pincode}`],
    ["GST", retailer.gst || "Not provided"],
    ["Registered", formatDate(retailer.joinedOn)],
  ];

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">{retailer.shopName}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {retailer.city} · {retailer.type}
            </p>
          </div>

          {retailer.status === "APPROVED" || retailer.status === "SUSPENDED" ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="QR scans" value={num(retailer.scans)} />
              <Stat label="Rewards claimed" value={num(retailer.claims)} />
              <Stat label="Claim rate" value={`${pct(retailer.claims, retailer.scans)}%`} />
            <Stat label="How to play views" value={num(retailer.howToPlayViews)} />
            </div>
          ) : null}

          <Card>
            <CardHeader title="Shop details" />
            <dl className="divide-y divide-slate-100 text-sm">
              {details.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[120px_1fr] gap-4 px-5 py-3">
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardHeader title="Documents" subtitle="Uploaded during registration" />
            <div className="grid gap-3 p-5 sm:grid-cols-3">
              {["GST certificate", "Shop photo", "Owner ID (PAN)"].map((doc) => (
                <div key={doc} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
                  <FileText size={18} className="text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-700">{doc}</p>
                    <p className="text-xs text-slate-400">PDF · 240 KB</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Cards this retailer can issue" subtitle="Dedicated cards are used first, then the general pool." />
            <div className="space-y-5 p-5">
              <CardRow title="Dedicated to this shop" empty="No dedicated cards assigned." batches={dedicated} />
              <CardRow title={`General pool (${retailer.city} · ${retailer.type})`} empty="No active general pool cards for this city and type." batches={general} />
            </div>
          </Card>
        </div>

        <RetailerActions
          initialStatus={retailer.status}
          qrToken={retailer.qrToken}
          shopName={retailer.shopName}
          rejectReason={retailer.rejectReason}
        />
      </div>
    </>
  );
}

function CardRow({ title, empty, batches }: { title: string; empty: string; batches: ReturnType<typeof dedicatedFor> }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-slate-500">{title}</p>
      {batches.length === 0 ? (
        <p className="text-sm text-slate-400">{empty}</p>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {batches.map((b) => (
            <div key={b.id} className="space-y-1">
              <RewardCard kind={b.kind} reward={b.reward} pool={b.pool} size="sm" />
              <p className="text-xs text-slate-500">{remaining(b) === null ? "Unlimited" : `${num(remaining(b)!)} left`}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
