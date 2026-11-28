"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Ticket, Store, Megaphone, PlayCircle, Users, Gift } from "lucide-react";

const items = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/cards", label: "Scratch cards", icon: Ticket },
  { href: "/admin/retailers", label: "Retailers", icon: Store },
  { href: "/admin/campaigns", label: "Campaigns & ads", icon: Megaphone },
  { href: "/admin/videos", label: "Video playlist", icon: PlayCircle },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/claims", label: "Claims", icon: Gift },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon size={16} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
