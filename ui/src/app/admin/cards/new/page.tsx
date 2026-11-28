"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle2 } from "lucide-react";
import { Button, ButtonLink, Card, CardHeader, DemoNote, Field, PageHeader, inputClass } from "@/components/ui";
import { RewardCard } from "@/components/reward-card";
import { CARD_KINDS, CARD_POOLS, CITIES, RETAILER_TYPES, campaigns, retailers, type CardKind, type CardPool, type City, type RetailerType } from "@/lib/data";
import { inr, num } from "@/lib/format";

const approved = retailers.filter((r) => r.status === "APPROVED");

const suggestions: Record<CardKind, string> = {
  COUPON: "10% OFF",
  FREE_PRODUCT: "Free Book Cricket",
  GIFT_VOUCHER: "₹100 Gift Card",
  BETTER_LUCK: "Better luck next time",
};

export default function NewCardBatchPage() {
  const [pool, setPool] = useState<CardPool>("GENERAL");
  const [kind, setKind] = useState<CardKind>("COUPON");
  const [reward, setReward] = useState(suggestions.COUPON);
  const [name, setName] = useState("");
  const [cost, setCost] = useState(50);
  const [quantity, setQuantity] = useState(1000);
  const [unlimited, setUnlimited] = useState(false);
  const [weight, setWeight] = useState(10);
  const [split, setSplit] = useState<"SHARED" | "EACH">("EACH");
  const [selectedRetailers, setSelectedRetailers] = useState<string[]>([]);
  const [locations, setLocations] = useState<("ALL" | City)[]>(["ALL"]);
  const [shopTypes, setShopTypes] = useState<("ALL" | RetailerType)[]>(["ALL"]);
  const [saved, setSaved] = useState(false);

  const isLuck = kind === "BETTER_LUCK";
  const totalCards = unlimited ? null : pool === "DEDICATED" && split === "EACH" ? quantity * selectedRetailers.length : quantity;
  const budget = totalCards === null || isLuck ? 0 : totalCards * cost;

  const chooseKind = (k: CardKind) => {
    setKind(k);
    setReward(suggestions[k]);
    if (k === "BETTER_LUCK") setCost(0);
    if (k === "COUPON") setCost(40);
    if (k === "FREE_PRODUCT") setCost(499);
    if (k === "GIFT_VOUCHER") setCost(100);
  };

  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const pickLocations = (value: "ALL" | City) => {
    const next = toggleChoice(locations, value, CITIES);
    setLocations(next);
    setSelectedRetailers((ids) => ids.filter((id) => matchesFilters(id, next, shopTypes)));
  };

  const pickTypes = (value: "ALL" | RetailerType) => {
    const next = toggleChoice(shopTypes, value, RETAILER_TYPES);
    setShopTypes(next);
    setSelectedRetailers((ids) => ids.filter((id) => matchesFilters(id, locations, next)));
  };

  const visibleRetailers = approved.filter(
    (r) => (locations.includes("ALL") || locations.includes(r.city)) && (shopTypes.includes("ALL") || shopTypes.includes(r.type))
  );

  if (saved) {
    return (
      <Card className="mx-auto mt-10 max-w-md p-8 text-center">
        <CheckCircle2 className="mx-auto text-emerald-500" size={40} />
        <h1 className="mt-4 text-lg font-semibold text-slate-900">Card batch created</h1>
        <p className="mt-1 text-sm text-slate-500">
          {totalCards === null ? "Unlimited" : num(totalCards)} × “{reward}” added to the{" "}
          {pool === "DEDICATED" ? "dedicated cards of the selected retailers" : "general pool"}.
        </p>
        <div className="my-6 flex justify-center">
          <RewardCard kind={kind} reward={reward} pool={pool} size="md" />
        </div>
        <div className="flex justify-center gap-2">
          <ButtonLink href="/admin/cards" variant="outline">
            Back to cards
          </ButtonLink>
          <Button onClick={() => setSaved(false)}>Create another</Button>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Link href="/admin/cards" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Scratch cards
      </Link>
      <PageHeader title="New card batch" subtitle="A batch is a stock of identical scratch cards." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(true);
        }}
        className="grid gap-6 xl:grid-cols-[1fr_340px]"
      >
        <div className="space-y-6">
          <Card>
            <CardHeader title="1. Choose the pool" subtitle="Who is allowed to issue these cards?" />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {(Object.keys(CARD_POOLS) as CardPool[]).map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setPool(p)}
                  className={`relative rounded-xl border p-4 text-left transition ${
                    pool === p ? "border-brand bg-brand-soft/60 ring-2 ring-brand/10" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {pool === p && <Check size={16} className="absolute right-3 top-3 text-brand" />}
                  <p className="text-sm font-semibold text-slate-900">{CARD_POOLS[p].label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{CARD_POOLS[p].description}</p>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="2. Card type" subtitle="What does the customer win?" />
            <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(CARD_KINDS) as CardKind[]).map((k) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => chooseKind(k)}
                  className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                    kind === k ? "border-brand bg-brand-soft/60 ring-2 ring-brand/10" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span className={`mt-0.5 h-8 w-8 shrink-0 rounded-lg bg-linear-to-br ${CARD_KINDS[k].gradient}`} />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">{CARD_KINDS[k].label}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{CARD_KINDS[k].description}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="3. Card details" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Campaign">
                <select className={inputClass} defaultValue="c1">
                  {campaigns
                    .filter((c) => c.status !== "ENDED")
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Batch name" hint="Only visible to admins">
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 10% Off Voucher" required />
              </Field>
              <Field label="Text shown on the card">
                <input className={inputClass} value={reward} onChange={(e) => setReward(e.target.value)} required />
              </Field>
              <Field label="Cost to brand per card (₹)" hint="Used for budget tracking">
                <input type="number" min={0} className={inputClass} value={cost} disabled={isLuck} onChange={(e) => setCost(Number(e.target.value))} />
              </Field>
              <Field
                label={pool === "DEDICATED" && split === "EACH" ? "Quantity per retailer" : "Total quantity"}
                hint={isLuck ? "Better luck cards can be unlimited" : undefined}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    className={inputClass}
                    value={quantity}
                    disabled={unlimited}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                  />
                  {isLuck && (
                    <label className="flex shrink-0 items-center gap-1.5 text-xs text-slate-600">
                      <input type="checkbox" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} /> Unlimited
                    </label>
                  )}
                </div>
              </Field>
              <Field label="Weight (chance)" hint="Higher weight = picked more often inside its pool">
                <input type="number" min={1} max={100} className={inputClass} value={weight} onChange={(e) => setWeight(Number(e.target.value))} />
              </Field>
              <Field label="Valid from">
                <input type="date" className={inputClass} defaultValue="2026-11-15" />
              </Field>
              <Field label="Valid until">
                <input type="date" className={inputClass} defaultValue="2026-11-30" />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Terms & redemption instructions">
                  <textarea
                    rows={3}
                    className={inputClass}
                    defaultValue="Percent off on your next FunFlaze purchase at this store. One use. Valid 48 hrs after claim."
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title={pool === "DEDICATED" ? "4. City, type, then retailers" : "4. City and retailer type"}
              subtitle={
                pool === "DEDICATED"
                  ? "Pick the cities and shop types, then the exact retailers. Only their QR codes can issue these cards."
                  : "Every approved retailer in these cities and types shares this stock."
              }
            />
            <div className="space-y-4 p-5">
              <ChipGroup title="City" options={["ALL", ...CITIES]} labels={{ ALL: "All cities" }} selected={locations} onToggle={pickLocations} />
              <ChipGroup
                title="Retailer type"
                options={["ALL", ...RETAILER_TYPES]}
                labels={{ ALL: "All types" }}
                selected={shopTypes}
                onToggle={pickTypes}
              />
              {pool === "DEDICATED" && (
                <>
                  <div className="flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-2">
                      <input type="radio" checked={split === "EACH"} onChange={() => setSplit("EACH")} /> Same quantity for each retailer
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="radio" checked={split === "SHARED"} onChange={() => setSplit("SHARED")} /> One stock shared by the selected retailers
                    </label>
                  </div>
                  <div className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {visibleRetailers.map((r) => (
                      <label
                        key={r.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition ${
                          selectedRetailers.includes(r.id) ? "border-accent bg-accent-soft/60" : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedRetailers.includes(r.id)}
                          onChange={() => setSelectedRetailers(toggle(selectedRetailers, r.id))}
                        />
                        <span>
                          <span className="block font-medium text-slate-800">{r.shopName}</span>
                          <span className="text-xs text-slate-500">
                            {r.city} · {r.type}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                  {visibleRetailers.length === 0 && <p className="text-sm text-slate-400">No approved retailers match this city and type.</p>}
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-8 xl:self-start">
          <Card className="p-5">
            <p className="mb-4 text-sm font-semibold text-slate-900">Preview</p>
            <div className="flex justify-center">
              <RewardCard kind={kind} reward={reward} pool={pool} size="lg" />
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              <Row label="Pool" value={CARD_POOLS[pool].label} />
              <Row label="Type" value={CARD_KINDS[kind].label} />
              <Row label="Total cards" value={totalCards === null ? "Unlimited" : num(totalCards)} />
              <Row label="Max budget" value={inr(budget)} />
              <Row label="Cities" value={locations.map((l) => (l === "ALL" ? "All cities" : l)).join(", ")} />
              <Row label="Retailer types" value={shopTypes.map((t) => (t === "ALL" ? "All types" : t)).join(", ")} />
              {pool === "DEDICATED" && <Row label="Retailers" value={String(selectedRetailers.length)} />}
              <Row label="Weight" value={String(weight)} />
            </dl>
          </Card>
          <DemoNote>Nothing is saved yet. The API will store this batch and generate the card stock.</DemoNote>
          <Button type="submit" className="w-full" disabled={pool === "DEDICATED" && selectedRetailers.length === 0}>
            Create card batch
          </Button>
        </div>
      </form>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-800">{value}</dd>
    </div>
  );
}

function toggleChoice<T extends string>(current: ("ALL" | T)[], value: "ALL" | T, all: readonly T[]): ("ALL" | T)[] {
  if (value === "ALL") return ["ALL"];
  const next = current.filter((v) => v !== "ALL");
  const toggled = (next.includes(value) ? next.filter((v) => v !== value) : [...next, value]) as T[];
  return toggled.length === 0 || toggled.length === all.length ? ["ALL"] : toggled;
}

function matchesFilters(id: string, locations: ("ALL" | City)[], types: ("ALL" | RetailerType)[]) {
  const retailer = approved.find((r) => r.id === id);
  if (!retailer) return false;
  return (locations.includes("ALL") || locations.includes(retailer.city)) && (types.includes("ALL") || types.includes(retailer.type));
}

function ChipGroup<T extends string>({
  title,
  options,
  labels,
  selected,
  onToggle,
}: {
  title: string;
  options: T[];
  labels?: Partial<Record<T, string>>;
  selected: T[];
  onToggle: (value: T) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-slate-500">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            type="button"
            key={o}
            onClick={() => onToggle(o)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              selected.includes(o) ? "border-brand bg-brand text-white" : "border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            {labels?.[o] ?? o}
          </button>
        ))}
      </div>
    </div>
  );
}
