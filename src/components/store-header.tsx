"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShoppingBag, ShoppingCart, X } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Katalog" },
  { href: "/pesanan", label: "Cek Pesanan" },
];

export function StoreHeader() {
  const pathname = usePathname();
  const { totalItemCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-border-default bg-surface-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-ink-primary rounded-[8px] py-1"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-brand-600 text-white">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            E-<span className="text-brand-600">Storez71</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Navigasi utama">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/" || pathname.startsWith("/produk/")
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "py-1.5 text-sm font-semibold transition-colors",
                  isActive
                    ? "text-brand-600 border-b-2 border-brand-600"
                    : "text-ink-secondary hover:text-ink-primary"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/keranjang"
            aria-label={`Keranjang belanja, ${totalItemCount} item`}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-[8px] px-3.5 text-sm font-semibold transition-colors",
              pathname === "/keranjang" || pathname === "/checkout"
                ? "bg-brand-800 text-white"
                : "bg-brand-700 text-white hover:bg-brand-800"
            )}
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Keranjang</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 py-0.5 text-xs font-bold tabular-nums text-white">
              {totalItemCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-store-nav"
            aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-border-default bg-surface-card text-ink-primary hover:bg-surface-page md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-store-nav"
          aria-label="Navigasi mobile"
          className="border-t border-border-default bg-surface-card px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/" || pathname.startsWith("/produk/")
                  : pathname.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "rounded-[8px] px-3 py-2.5 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-brand-50 text-brand-700"
                      : "text-ink-secondary hover:bg-surface-page hover:text-ink-primary"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
