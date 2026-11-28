import { Badge, Card, PageHeader, Table, Td } from "@/components/ui";
import { claims, getBatch, getRetailer, type ClaimStatus, type Tone } from "@/lib/data";
import { maskPhone } from "@/lib/format";

const statusTone: Record<ClaimStatus, Tone> = { CLAIMED: "blue", REDEEMED: "green", EXPIRED: "slate" };

export default function ClaimsPage() {
  return (
    <>
      <PageHeader title="Claims" subtitle="Every reward assigned to a verified customer, with the retailer whose QR was scanned." />
      <Card>
        <Table head={["Reward code", "Customer", "Reward", "Pool", "Retailer", "Status", "Time"]}>
          {claims.map((c) => {
            const batch = getBatch(c.batchId)!;
            return (
              <tr key={c.id}>
                <Td className="font-mono text-xs text-slate-700">{c.code}</Td>
                <Td>{maskPhone(c.customerPhone)}</Td>
                <Td className="font-medium text-slate-800">{batch.reward}</Td>
                <Td>
                  <Badge tone={batch.pool === "DEDICATED" ? "orange" : "blue"}>{batch.pool === "DEDICATED" ? "Dedicated" : "General"}</Badge>
                </Td>
                <Td className="text-slate-600">{getRetailer(c.retailerId)?.shopName}</Td>
                <Td>
                  <Badge tone={statusTone[c.status]}>{c.status.toLowerCase()}</Badge>
                </Td>
                <Td className="text-slate-500">{c.at}</Td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </>
  );
}
