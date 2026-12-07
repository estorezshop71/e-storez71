"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  ShoppingCart,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/produk", label: "Produk", icon: Package, exact: false },
  { href: "/admin/pesanan", label: "Pesanan", icon: ShoppingCart, exact: false },
  { href: "/admin/diskon", label: "Diskon", icon: Tag, exact: false },
];

interface AdminShellProps {
  adminEmail: string;
  children: React.ReactNode;
}

export function AdminShell({ adminEmail, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  React.useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  async function handleLogout() {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      toast.success("Anda telah keluar dari dashboard admin.");
      router.push("/admin/login");
      router.refresh();
    } catch {
      toast.error("Gagal keluar dari sesi admin. Coba lagi.");
    } finally {
      setIsSigningOut(false);
    }
  }

  const sidebarNav = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-border-default px-5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-ink-primary"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-brand-600 text-white">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              E-<span className="text-brand-600">Storez71</span>
            </span>
          </Link>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
            Admin
          </span>
        </div>

        <nav className="flex flex-col gap-1 p-3" aria-label="Menu admin">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-secondary hover:bg-surface-page hover:text-ink-primary"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-brand-600" : "text-ink-secondary"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border-default p-3">
        <p className="mb-2 truncate px-3 text-xs text-ink-secondary" title={adminEmail}>
          {adminEmail}
        </p>
        <Link
          href="/"
          className="mb-1 flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-page hover:text-ink-primary"
        >
          <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Lihat Toko</span>
        </Link>
        <button
          type="button"
          disabled={isSigningOut}
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left text-sm font-semibold text-status-error transition-colors hover:bg-status-error-bg disabled:opacity-50 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isSigningOut ? "Keluar..." : "Keluar"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-page">
      <aside className="hidden w-64 shrink-0 border-r border-border-default bg-surface-card lg:block">
        <div className="sticky top-0 h-screen">{sidebarNav}</div>
      </aside>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi admin"
        >
          <div
            className="fixed inset-0 bg-ink-primary/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-border-default bg-surface-card">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu admin"
              className="absolute right-3 top-3.5 inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-ink-secondary hover:bg-surface-page cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            {sidebarNav}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border-default bg-surface-card px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu admin"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-border-default bg-surface-card text-ink-primary hover:bg-surface-page cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="text-base font-bold text-ink-primary">
            E-<span className="text-brand-600">Storez71</span> Admin
          </span>
          <div className="w-10" aria-hidden="true" />
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
