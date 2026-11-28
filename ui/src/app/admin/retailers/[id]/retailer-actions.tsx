"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, RefreshCw } from "lucide-react";
import { Badge, Button, Card, CardHeader, DemoNote, inputClass } from "@/components/ui";
import { QrCode } from "@/components/qr-code";
import { APP_URL, RETAILER_STATUS, type RetailerStatus } from "@/lib/data";

export function RetailerActions({
  initialStatus,
  qrToken,
  shopName,
  rejectReason,
}: {
  initialStatus: RetailerStatus;
  qrToken: string;
  shopName: string;
  rejectReason?: string;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [reason, setReason] = useState(rejectReason ?? "");
  const [rejecting, setRejecting] = useState(false);
  const scanUrl = `${APP_URL}/s/${qrToken}`;

  return (
    <div className="space-y-4 xl:sticky xl:top-8 xl:self-start">
      <Card>
        <CardHeader title="Verification" action={<Badge tone={RETAILER_STATUS[status].tone}>{RETAILER_STATUS[status].label}</Badge>} />
        <div className="space-y-3 p-5">
          {(status === "PENDING" || status === "UNDER_REVIEW") && !rejecting && (
            <>
              <p className="text-sm text-slate-500">Check the details and documents, then approve to issue a unique QR code.</p>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => setStatus("APPROVED")}>
                  Approve & issue QR
                </Button>
                <Button variant="danger" onClick={() => setRejecting(true)}>
                  Reject
                </Button>
              </div>
            </>
          )}

          {rejecting && (
            <>
              <textarea
                rows={3}
                className={inputClass}
                placeholder="Reason shown to the retailer"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <div className="flex gap-2">
                <Button
                  variant="danger"
                  className="flex-1"
                  disabled={!reason.trim()}
                  onClick={() => {
                    setStatus("REJECTED");
                    setRejecting(false);
                  }}
                >
                  Confirm rejection
                </Button>
                <Button variant="ghost" onClick={() => setRejecting(false)}>
                  Cancel
                </Button>
              </div>
            </>
          )}

          {status === "REJECTED" && !rejecting && (
            <>
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{reason || "Rejected"}</p>
              <p className="text-xs text-slate-500">The retailer can fix the details and resubmit.</p>
            </>
          )}

          {status === "APPROVED" && (
            <Button variant="danger" className="w-full" onClick={() => setStatus("SUSPENDED")}>
              Suspend retailer (QR stops working)
            </Button>
          )}

          {status === "SUSPENDED" && (
            <>
              <p className="text-sm text-slate-500">QR is disabled. Rewards already claimed stay valid.</p>
              <Button variant="outline" className="w-full" onClick={() => setStatus("APPROVED")}>
                Reinstate retailer
              </Button>
            </>
          )}
        </div>
      </Card>

      {(status === "APPROVED" || status === "SUSPENDED") && (
        <Card>
          <CardHeader title="Retailer QR code" subtitle="Unique UUID per retailer" />
          <div className="space-y-4 p-5">
            <div className={`mx-auto w-fit rounded-xl border border-slate-200 p-3 ${status === "SUSPENDED" ? "opacity-30" : ""}`}>
              <QrCode value={scanUrl} size={180} />
            </div>
            <p className="break-all rounded-lg bg-slate-50 p-2 font-mono text-[11px] text-slate-500">{qrToken}</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline">
                <Download size={14} /> Poster
              </Button>
              <Button variant="outline">
                <RefreshCw size={14} /> Regenerate
              </Button>
            </div>
            <Link href={`/s/${qrToken}`} className="block text-center text-xs font-medium text-brand hover:underline">
              Open what customers see at {shopName} →
            </Link>
          </div>
        </Card>
      )}

      <DemoNote>Actions only change this screen. The API will save them and notify the retailer by SMS.</DemoNote>
    </div>
  );
}
