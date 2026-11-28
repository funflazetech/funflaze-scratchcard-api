import Link from "next/link";
import { ArrowRight, LayoutDashboard, Smartphone, Store } from "lucide-react";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui";
import { retailers } from "@/lib/data";

const demoToken = retailers[0].qrToken;

const apps = [
  {
    href: "/admin",
    icon: LayoutDashboard,
    title: "Admin panel",
    body: "Register retailers, approve them and issue QR codes, create dedicated and general pool scratch cards, manage ads and see reports.",
  },
  {
    href: "/retailer",
    icon: Store,
    title: "Retailer portal",
    body: "Approved shops download their unique QR and see their cards, how-to-play views and rewards. Accounts are created by admin.",
  },
  {
    href: `/s/${demoToken}`,
    icon: Smartphone,
    title: "Customer scan",
    body: "After the shop QR: How to play (one product video) or Get reward (scratch, then phone and OTP).",
  },
];

const flow = [
  "Admin creates scratch cards",
  "Admin registers the shop & approves it",
  "Unique QR issued to the shop",
  "Customer scans the shop QR",
  "Scratches, then verifies OTP",
  "Card allotted to shop and number",
];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
      <Logo />
      <h1 className="mt-10 max-w-2xl text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
        Retailer QR <span className="text-accent">Scratch & Win</span> platform
      </h1>
      <p className="mt-3 max-w-2xl text-slate-500">
        A clickable UI demo with sample data. Open any of the three apps below to walk through the full flow.
      </p>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {apps.map(({ href, icon: Icon, title, body }) => (
          <Link key={href} href={href} className="group">
            <Card className="h-full p-6 transition group-hover:border-brand/40 group-hover:shadow-sm">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-soft text-brand">
                <Icon size={18} />
              </span>
              <p className="mt-4 flex items-center gap-1 font-semibold text-slate-900">
                {title} <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
              </p>
              <p className="mt-1 text-sm text-slate-500">{body}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="mt-10 p-6">
        <p className="text-sm font-semibold text-slate-900">How it works</p>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {flow.map((f, i) => (
            <li key={f}>
              <span className="text-xs font-semibold text-accent">Step {i + 1}</span>
              <p className="mt-1 text-sm text-slate-700">{f}</p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
