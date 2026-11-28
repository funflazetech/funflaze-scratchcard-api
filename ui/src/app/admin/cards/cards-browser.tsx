"use client";

import { useState } from "react";
import { Badge, Card, Progress } from "@/components/ui";
import { RewardCard } from "@/components/reward-card";
import {
  CARD_KINDS,
  CARD_POOLS,
  cardBatches,
  getRetailer,
  remaining,
  type BatchStatus,
  type CardKind,
  type CardPool,
  type Tone,
} from "@/lib/data";
import { formatDate, inr, num, pct } from "@/lib/format";

const statusTone: Record<BatchStatus, Tone> = {
  ACTIVE: "green",
  PAUSED: "amber",
  SCHEDULED: "blue",
  EXHAUSTED: "slate",
};

export function CardsBrowser() {
  const [pool, setPool] = useState<CardPool | "ALL">("ALL");
  const [kind, setKind] = useState<CardKind | "ALL">("ALL");

  const list = cardBatches.filter((b) => (pool === "ALL" || b.pool === pool) && (kind === "ALL" || b.kind === kind));
  const tabs: { id: CardPool | "ALL"; label: string; count: number }[] = [
    { id: "ALL", label: "All cards", count: cardBatches.length },
    { id: "DEDICATED", label: "Dedicated", count: cardBatches.filter((b) => b.pool === "DEDICATED").length },
    { id: "GENERAL", label: "General pool", count: cardBatches.filter((b) => b.pool === "GENERAL").length },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-slate-200 bg-white p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setPool(t.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                pool === t.id ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t.label} <span className="opacity-60">{t.count}</span>
            </button>
          ))}
        </div>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as CardKind | "ALL")}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All card types</option>
          {Object.entries(CARD_KINDS).map(([id, k]) => (
            <option key={id} value={id}>
              {k.label}
            </option>
          ))}
        </select>
      </div>

      {pool !== "ALL" && <p className="mb-4 text-sm text-slate-500">{CARD_POOLS[pool].description}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((b) => {
          const left = remaining(b);
          return (
            <Card key={b.id} className="flex gap-4 p-4">
              <RewardCard kind={b.kind} reward={b.reward} pool={b.pool} size="sm" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{b.name}</p>
                    <p className="text-xs text-slate-500">
                      {CARD_KINDS[b.kind].label} · weight {b.weight} · {b.costPerCard ? `${inr(b.costPerCard)}/card` : "no cost"}
                    </p>
                  </div>
                  <Badge tone={statusTone[b.status]}>{b.status.toLowerCase()}</Badge>
                </div>

                {left === null ? (
                  <p className="text-xs text-slate-500">Unlimited · {num(b.issued)} issued</p>
                ) : (
                  <>
                    <Progress value={pct(b.issued, b.quantity!)} />
                    <p className="text-xs text-slate-500">
                      {num(b.issued)} issued · {num(b.claimed)} claimed · <span className="font-medium text-slate-700">{num(left)} left</span> of {num(b.quantity!)}
                    </p>
                  </>
                )}

                <div className="flex flex-wrap gap-1">
                  {b.locations.map((place) => (
                    <Badge key={place} tone="blue">
                      {place === "ALL" ? "All cities" : place}
                    </Badge>
                  ))}
                  {b.retailerTypes.map((shopType) => (
                    <Badge key={shopType}>{shopType === "ALL" ? "All types" : shopType}</Badge>
                  ))}
                  {b.pool === "DEDICATED" &&
                    b.retailerIds.map((id) => (
                      <Badge key={id} tone="orange">
                        {getRetailer(id)?.shopName}
                      </Badge>
                    ))}
                </div>
                <p className="text-xs text-slate-400">
                  {formatDate(b.validFrom)} – {formatDate(b.validTo)}
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
