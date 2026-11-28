import Link from "next/link";
import { Download, ExternalLink } from "lucide-react";
import { Badge, Button, Card, CardHeader, DemoNote, Stat, Table, Td } from "@/components/ui";
import { QrCode } from "@/components/qr-code";
import { APP_URL, claims, getBatch, retailers } from "@/lib/data";
import { maskPhone, num, pct } from "@/lib/format";

export default function RetailerDashboard() {
  const retailer = retailers[0];
  const myClaims = claims.filter((c) => c.retailerId === retailer.id);

  return (
    <div className="space-y-6">
      <DemoNote>Logged in as {retailer.owner} (phone + OTP). Customer numbers are masked for privacy.</DemoNote>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Namaste, {retailer.owner.split(" ")[0]} 👋</h1>
          <p className="mt-1 text-sm text-slate-500">
            {retailer.shopName} · {retailer.city} · {retailer.type}
          </p>
        </div>
        <Badge tone="green">Approved · QR active</Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Scans today" value="64" />
        <Stat label="Total scans" value={num(retailer.scans)} />
        <Stat label="Rewards claimed" value={num(retailer.claims)} />
        <Stat label="Claim rate" value={`${pct(retailer.claims, retailer.scans)}%`} />
        <Stat label="How to play views" value={num(retailer.howToPlayViews)} hint="From this shop's QR" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card>
          <CardHeader title="Your shop QR" subtitle="Print and place near the billing counter" />
          <div className="space-y-4 p-5 text-center">
            <div className="mx-auto w-fit rounded-xl border border-slate-200 p-3">
              <QrCode value={`${APP_URL}/s/${retailer.qrToken}`} size={190} />
            </div>
            <p className="text-sm font-medium text-slate-700">Scan · Watch · Scratch · Win</p>
            <Button variant="outline" className="w-full">
              <Download size={14} /> Download poster
            </Button>
            <Link
              href={`/s/${retailer.qrToken}`}
              className="flex items-center justify-center gap-1 text-xs font-medium text-brand hover:underline"
            >
              Preview customer experience <ExternalLink size={12} />
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent rewards at your shop" subtitle="Customers who claimed at this counter" />
          <Table head={["Customer", "Reward", "Code", "Status"]}>
            {myClaims.map((c) => (
              <tr key={c.id}>
                <Td>{maskPhone(c.customerPhone)}</Td>
                <Td className="font-medium">{getBatch(c.batchId)?.reward}</Td>
                <Td className="font-mono text-xs">{c.code}</Td>
                <Td>
                  <Badge tone={c.status === "REDEEMED" ? "green" : c.status === "CLAIMED" ? "blue" : "slate"}>{c.status.toLowerCase()}</Badge>
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
    </div>
  );
}
