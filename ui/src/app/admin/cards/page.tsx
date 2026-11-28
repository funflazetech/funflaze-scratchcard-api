import { Plus } from "lucide-react";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { CardsBrowser } from "./cards-browser";

const steps = [
  { title: "Customer scans Retailer X's QR", body: "We know the retailer, their city and shop type." },
  { title: "Dedicated cards first", body: "If X has active dedicated cards with stock, one is picked by weight." },
  { title: "Then the general pool", body: "Otherwise a card is picked from the pool for X's city and retailer type." },
  { title: "Nothing left?", body: "Customer sees “Better luck next time” and the budget is never exceeded." },
];

export default function CardsPage() {
  return (
    <>
      <PageHeader
        title="Scratch cards"
        subtitle="Create card batches, choose the pool and track stock."
        action={
          <ButtonLink href="/admin/cards/new">
            <Plus size={16} /> New card batch
          </ButtonLink>
        }
      />

      <Card className="mb-6 p-5">
        <p className="mb-4 text-sm font-semibold text-slate-900">How a card is picked when a customer scratches</p>
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-slate-800">{s.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <CardsBrowser />
    </>
  );
}
