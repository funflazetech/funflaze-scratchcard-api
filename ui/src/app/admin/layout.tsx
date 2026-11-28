import { Suspense } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/admin-nav";
import { Logo } from "@/components/logo";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="lg:flex">
      <aside className="border-b border-slate-200 bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="mb-4 lg:mb-6">
          <Logo suffix="Admin" />
        </div>
        <Suspense>
          <AdminNav />
        </Suspense>
        <div className="mt-auto hidden space-y-1 border-t border-slate-100 pt-4 text-xs lg:block">
          <Link href="/retailer" className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-slate-500 hover:bg-slate-100">
            <ExternalLink size={12} /> Retailer portal
          </Link>
          <Link href="/s/7f3c9a2e-41b8-4d6a-9c1e-2b5d8f0a6e13" className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-slate-500 hover:bg-slate-100">
            <ExternalLink size={12} /> Customer scan demo
          </Link>
          <div className="flex items-center gap-2 px-3 pt-3">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">SA</span>
            <div>
              <p className="font-medium text-slate-700">Super Admin</p>
              <p className="text-slate-400">admin@funflaze.com</p>
            </div>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
