import { Plus, Upload } from "lucide-react";
import { Badge, Button, Card, CardHeader, PageHeader, Progress, Table, Td } from "@/components/ui";
import { adVideos, campaigns, type Campaign, type Tone } from "@/lib/data";
import { duration, formatDate, inr, num, pct } from "@/lib/format";

const statusTone: Record<Campaign["status"], Tone> = { ACTIVE: "green", SCHEDULED: "blue", ENDED: "slate" };
const targetOrder = { RETAILER: 1, CITY: 2, STATE: 3, ALL: 4 };

export default function CampaignsPage() {
  const videos = [...adVideos].sort((a, b) => targetOrder[a.targetType] - targetOrder[b.targetType]);

  return (
    <>
      <PageHeader
        title="Campaigns & ads"
        subtitle="Each campaign has a budget, a claim rule and unskippable ad videos targeted by region."
        action={
          <Button>
            <Plus size={16} /> New campaign
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {campaigns.map((c) => (
          <Card key={c.id} className="space-y-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-slate-900">{c.name}</p>
              <Badge tone={statusTone[c.status]}>{c.status.toLowerCase()}</Badge>
            </div>
            <p className="text-xs text-slate-500">
              {formatDate(c.start)} – {formatDate(c.end)}
            </p>
            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>Budget used</span>
                <span className="font-medium text-slate-700">
                  {inr(c.spent)} / {inr(c.budget)}
                </span>
              </div>
              <Progress value={pct(c.spent, c.budget)} tone="accent" />
            </div>
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Rule: {c.claimRule}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Ad videos · FunFlaze Scratch & Win 2026"
          subtitle="The most specific match plays: retailer → city → state → All India (default)."
          action={
            <Button variant="outline">
              <Upload size={14} /> Upload ad
            </Button>
          }
        />
        <Table head={["Video", "Language", "Length", "Plays for", "Views", "Completed"]}>
          {videos.map((v) => (
            <tr key={v.id}>
              <Td className="font-medium text-slate-800">{v.title}</Td>
              <Td className="text-slate-600">{v.language}</Td>
              <Td className="text-slate-600">{duration(v.durationSec)} · unskippable</Td>
              <Td>
                <Badge tone={v.targetType === "ALL" ? "slate" : v.targetType === "STATE" ? "blue" : "orange"}>
                  {v.targetType === "ALL" ? v.target : `${v.targetType.toLowerCase()}: ${v.target}`}
                </Badge>
              </Td>
              <Td>{num(v.views)}</Td>
              <Td>{v.completionRate}%</Td>
            </tr>
          ))}
        </Table>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Ads are hosted on Bunny Stream / Cloudflare R2. The server only unlocks the scratch card after the full 2:00 has been watched.
        </p>
      </Card>
    </>
  );
}
