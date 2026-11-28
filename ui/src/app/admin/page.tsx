import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, ButtonLink, Card, CardHeader, PageHeader, Progress, Stat, Table, Td } from "@/components/ui";
import { campaigns, cardBatches, claims, funnel, getBatch, getRetailer, retailers, remaining } from "@/lib/data";
import { formatDate, inr, maskPhone, num, pct } from "@/lib/format";

export default function AdminDashboard() {
  const active = campaigns.find((c) => c.status === "ACTIVE")!;
  const awaiting = retailers
    .filter((r) => r.status === "PENDING" || r.status === "UNDER_REVIEW")
    .slice()
    .sort((a, b) => b.joinedOn.localeCompare(a.joinedOn));
  const approved = retailers.filter((r) => r.status === "APPROVED").length;
  const lowStock = cardBatches.filter((b) => b.status === "ACTIVE" && b.quantity && remaining(b)! / b.quantity < 0.35);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`${active.name} · ${active.claimRule}`}
        action={<ButtonLink href="/admin/cards/new">Create scratch cards</ButtonLink>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="QR scans (campaign)" value={num(funnel[0].value)} hint="+1,284 today" />
        <Stat label="Rewards claimed" value={num(funnel[4].value)} hint={`${pct(funnel[4].value, funnel[0].value)}% of scans`} />
        <Stat label="Budget used" value={inr(active.spent)} hint={`of ${inr(active.budget)}`} />
        <Stat label="Approved retailers" value={approved} hint={`${awaiting.length} waiting for review`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Customer funnel" subtitle="From QR scan to redeemed reward" />
          <div className="space-y-3 p-5">
            {funnel.map((step) => (
              <div key={step.label} className="grid grid-cols-[130px_1fr_90px] items-center gap-3 text-sm">
                <span className="text-slate-600">{step.label}</span>
                <Progress value={pct(step.value, funnel[0].value)} />
                <span className="text-right font-medium text-slate-900">{num(step.value)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Retailers awaiting review"
            action={
              <Link href="/admin/retailers" className="text-xs font-medium text-brand hover:underline">
                View all
              </Link>
            }
          />
          <ul className="divide-y divide-slate-100">
            {awaiting.slice(0, 8).map((r) => (
              <li key={r.id}>
                <Link href={`/admin/retailers/${r.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{r.shopName}</p>
                    <p className="text-xs text-slate-500">
                      {r.city} · {r.type} · {formatDate(r.joinedOn)}
                    </p>
                  </div>
                  <ArrowRight size={14} className="text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Latest claims"
            action={
              <Link href="/admin/claims" className="text-xs font-medium text-brand hover:underline">
                View all
              </Link>
            }
          />
          <Table head={["Customer", "Reward", "Retailer", "Time"]}>
            {claims.slice(0, 5).map((c) => (
              <tr key={c.id}>
                <Td>{maskPhone(c.customerPhone)}</Td>
                <Td className="font-medium">{getBatch(c.batchId)?.reward}</Td>
                <Td className="text-slate-500">{getRetailer(c.retailerId)?.shopName}</Td>
                <Td className="text-slate-500">{c.at}</Td>
              </tr>
            ))}
          </Table>
        </Card>

        <Card>
          <CardHeader title="Low stock card batches" subtitle="Less than 35% remaining" />
          <ul className="divide-y divide-slate-100">
            {lowStock.map((b) => (
              <li key={b.id} className="space-y-2 px-5 py-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{b.name}</span>
                  <Badge tone={b.pool === "DEDICATED" ? "orange" : "blue"}>{b.pool === "DEDICATED" ? "Dedicated" : "General"}</Badge>
                </div>
                <Progress value={pct(remaining(b)!, b.quantity!)} tone="accent" />
                <p className="text-xs text-slate-500">
                  {num(remaining(b)!)} of {num(b.quantity!)} left
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
