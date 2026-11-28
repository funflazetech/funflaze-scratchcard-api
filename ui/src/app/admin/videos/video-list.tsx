"use client";

import { useState } from "react";
import { Eye, EyeOff, PlayCircle, RefreshCw } from "lucide-react";
import { Badge, Button, Card, CardHeader, DemoNote, Table, Td } from "@/components/ui";
import { productVideos } from "@/lib/data";
import { formatDate, num } from "@/lib/format";

export function VideoList() {
  const [videos, setVideos] = useState(productVideos);
  const [syncedAt, setSyncedAt] = useState("12 Nov 2026, 9:30 PM");
  const [syncing, setSyncing] = useState(false);

  const sync = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      setSyncedAt("Just now");
    }, 900);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={`${videos.filter((v) => !v.hidden).length} videos visible to customers`}
          subtitle={`Auto-sync every 30 minutes · last synced ${syncedAt}`}
          action={
            <Button variant="outline" onClick={sync} disabled={syncing}>
              <RefreshCw size={14} className={syncing ? "animate-spin" : ""} /> {syncing ? "Syncing…" : "Sync now"}
            </Button>
          }
        />
        <Table head={["Video", "Item code", "Product", "Category", "Published", "Taps to YouTube", "Visible"]}>
          {videos.map((v) => (
            <tr key={v.id} className={v.hidden ? "opacity-50" : ""}>
              <Td>
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  <PlayCircle size={16} className="text-red-500" /> {v.title}
                </span>
              </Td>
              <Td className="font-mono text-xs text-slate-500">{v.itemCode || "—"}</Td>
              <Td className="text-slate-600">{v.product}</Td>
              <Td>
                <Badge>{v.category}</Badge>
              </Td>
              <Td className="text-slate-500">{formatDate(v.publishedAt)}</Td>
              <Td>{num(v.clicks)}</Td>
              <Td>
                <button
                  onClick={() => setVideos(videos.map((x) => (x.id === v.id ? { ...x, hidden: !x.hidden } : x)))}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  {v.hidden ? <EyeOff size={14} /> : <Eye size={14} />} {v.hidden ? "Hidden" : "Shown"}
                </button>
              </Td>
            </tr>
          ))}
        </Table>
      </Card>
      <DemoNote>The API will read the playlist with the YouTube Data API and only accept videos from the FunFlaze channel.</DemoNote>
    </div>
  );
}
