import Link from "next/link";
import { Logo } from "@/components/logo";

export default function RetailerLayout({ children }: LayoutProps<"/retailer">) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Logo suffix="Retailer" />
          <nav className="flex gap-4 text-sm text-slate-600">
            <Link href="/retailer" className="hover:text-brand">
              Dashboard
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
