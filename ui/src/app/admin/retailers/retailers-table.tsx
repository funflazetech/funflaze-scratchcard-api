"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge, Card, Table, Td, inputClass } from "@/components/ui";
import { RETAILER_STATUS, retailers, type RetailerStatus } from "@/lib/data";
import { formatDate, num } from "@/lib/format";

const filters: (RetailerStatus | "ALL")[] = ["ALL", "PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED", "SUSPENDED"];

export function RetailersTable() {
  const [status, setStatus] = useState<RetailerStatus | "ALL">("ALL");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const list = retailers
    .filter(
      (r) =>
        (status === "ALL" || r.status === status) &&
        (!q || [r.shopName, r.owner, r.city, r.phone].some((v) => v.toLowerCase().includes(q))),
    )
    .slice()
    .sort((a, b) => b.joinedOn.localeCompare(a.joinedOn) || a.shopName.localeCompare(b.shopName));

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
        <div className="flex flex-wrap gap-1">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                status === f ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f === "ALL" ? "All" : RETAILER_STATUS[f].label} ·{" "}
              {f === "ALL" ? retailers.length : retailers.filter((r) => r.status === f).length}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} pl-8`} placeholder="Search shop, owner, city" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>
      <Table head={["Shop", "Owner", "Location", "Status", "Scans", "Claims", "Registered"]}>
        {list.map((r) => (
          <tr key={r.id} className="hover:bg-slate-50">
            <Td>
              <Link href={`/admin/retailers/${r.id}`} className="font-medium text-brand hover:underline">
                {r.shopName}
              </Link>
              <p className="text-xs text-slate-400">{r.type}</p>
            </Td>
            <Td className="text-slate-600">{r.owner}</Td>
            <Td className="text-slate-600">
              {r.city}
            </Td>
            <Td>
              <Badge tone={RETAILER_STATUS[r.status].tone}>{RETAILER_STATUS[r.status].label}</Badge>
            </Td>
            <Td>{num(r.scans)}</Td>
            <Td>{num(r.claims)}</Td>
            <Td className="text-slate-500">{formatDate(r.joinedOn)}</Td>
          </tr>
        ))}
      </Table>
      {list.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No retailers match this filter.</p>}
    </Card>
  );
}
