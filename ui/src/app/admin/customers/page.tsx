import { Badge, Card, PageHeader, Stat, Table, Td } from "@/components/ui";
import { customers, getRetailer } from "@/lib/data";
import { formatDate, maskPhone } from "@/lib/format";

export default function CustomersPage() {
  return (
    <>
      <PageHeader title="Customers" subtitle="Created automatically when a phone number is verified by OTP." />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Verified customers" value="31,904" />
        <Stat label="New this week" value="4,218" />
        <Stat label="Repeat customers" value="38%" hint="Scanned 2 or more times" />
        <Stat label="Blocked numbers" value={customers.filter((c) => c.blocked).length} hint="Fraud or abuse" />
      </div>

      <Card>
        <Table head={["Phone", "City", "First seen", "Scans", "Claims", "Last retailer", "Status"]}>
          {customers.map((c) => (
            <tr key={c.id}>
              <Td className="font-medium text-slate-800">{maskPhone(c.phone)}</Td>
              <Td className="text-slate-600">{c.city}</Td>
              <Td className="text-slate-500">{formatDate(c.firstSeen)}</Td>
              <Td>{c.scans}</Td>
              <Td>{c.claims}</Td>
              <Td className="text-slate-600">{getRetailer(c.lastRetailerId)?.shopName}</Td>
              <Td>{c.blocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}</Td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
