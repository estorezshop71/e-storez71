import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ProductImage } from "@/components/product-image";
import { getActiveProducts } from "@/lib/queries/products";
import {
  getProductBaseWeight,
  getProductPriceRange,
  getProductTotalStock,
} from "@/lib/types";
import { cn, formatBerat, formatRupiah } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Katalog Produk | E-Storez71",
  description:
    "Belanja produk pilihan dengan pembayaran QRIS atau Transfer Bank BCA dan ongkir otomatis di E-Storez71.",
  openGraph: {
    title: "Katalog Produk | E-Storez71",
    description:
      "Belanja produk pilihan dengan pembayaran QRIS atau Transfer Bank BCA dan ongkir otomatis di E-Storez71.",
    type: "website",
  },
};

interface CatalogPageProps {
  searchParams: Promise<{ kategori?: string }>;
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const { kategori } = await searchParams;
  const activeProducts = await getActiveProducts();

  const categories = Array.from(
    new Set(activeProducts.map((product) => product.category))
  ).sort((a, b) => a.localeCompare(b, "id"));

  const selectedCategory =
    kategori && categories.includes(kategori) ? kategori : null;

  const visibleProducts = selectedCategory
    ? activeProducts.filter((product) => product.category === selectedCategory)
    : activeProducts;

  return (
    <div>
      <section className="border-b border-border-default bg-surface-card">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="max-w-2xl space-y-4">
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-ink-primary sm:text-[36px]">
              Belanja produk pilihan, bayar lewat QRIS atau Transfer Bank BCA
            </h1>
            <p className="max-w-[70ch] text-base leading-relaxed text-ink-secondary">
              Pesan langsung tanpa membuat akun. Ongkos kirim dihitung otomatis
              sesuai kota tujuan, dan bukti pembayaran dikirim ke email Anda.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild>
                <a href="#daftar-produk">
                  Lihat Katalog
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/pesanan">Cek Riwayat Pesanan</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section
        id="daftar-produk"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12"
      >
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-ink-primary">
              Daftar Produk
            </h2>
            <p className="text-sm text-ink-secondary">
              Pilih produk untuk melihat detail varian, berat, dan ketersediaan stok.
            </p>
          </div>
          <p className="text-sm font-medium text-ink-secondary">
            Menampilkan {visibleProducts.length} produk
          </p>
        </div>

        {categories.length > 0 && (
          <div
            role="navigation"
            aria-label="Filter kategori produk"
            className="mb-6 flex flex-wrap gap-2"
          >
            <Link
              href="/#daftar-produk"
              className={cn(
                "rounded-[8px] border px-3.5 py-2 text-sm font-semibold transition-colors",
                !selectedCategory
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-border-default bg-surface-card text-ink-secondary hover:bg-surface-page hover:text-ink-primary"
              )}
            >
              Semua ({activeProducts.length})
            </Link>
            {categories.map((cat) => {
              const count = activeProducts.filter((p) => p.category === cat).length;
              const isSelected = selectedCategory === cat;
              return (
                <Link
                  key={cat}
                  href={`/?kategori=${encodeURIComponent(cat)}#daftar-produk`}
                  className={cn(
                    "rounded-[8px] border px-3.5 py-2 text-sm font-semibold transition-colors",
                    isSelected
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-border-default bg-surface-card text-ink-secondary hover:bg-surface-page hover:text-ink-primary"
                  )}
                >
                  {cat} ({count})
                </Link>
              );
            })}
          </div>
        )}

        {visibleProducts.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-ink-secondary">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-semibold text-ink-primary">
              Belum ada produk tersedia
            </h3>
            <p className="mt-1 text-sm text-ink-secondary">
              Silakan kembali lagi nanti untuk melihat produk terbaru kami.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProducts.map((product) => {
              const totalStock = getProductTotalStock(product);
              const isOutOfStock = totalStock === 0;
              const baseWeight = getProductBaseWeight(product);
              const priceRange = getProductPriceRange(product);

              return (
                <Card key={product.id} className="flex flex-col overflow-hidden">
                  <Link
                    href={`/produk/${product.slug}`}
                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="aspect-[4/3] w-full border-b border-border-default"
                    />
                  </Link>

                  <CardContent className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-secondary">
                        {product.category}
                      </span>
                      {isOutOfStock ? (
                        <Badge variant="error">Stok Habis</Badge>
                      ) : (
                        <Badge variant="default">Tersedia</Badge>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold leading-snug text-ink-primary">
                        <Link
                          href={`/produk/${product.slug}`}
                          className="hover:text-brand-700"
                        >
                          {product.name}
                        </Link>
                      </h3>
                      <p className="line-clamp-2 text-sm text-ink-secondary">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-auto flex items-baseline justify-between gap-2 pt-2">
                      <p className="text-xl font-bold tabular-nums text-ink-primary">
                        {priceRange.min === priceRange.max
                          ? formatRupiah(priceRange.min)
                          : `${formatRupiah(priceRange.min)} - ${formatRupiah(priceRange.max)}`}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {isOutOfStock
                          ? "Stok: 0"
                          : `Stok: ${totalStock} | ${formatBerat(baseWeight)}`}
                      </p>
                    </div>
                  </CardContent>

                  <CardFooter className="p-5 pt-0">
                    <Button
                      variant={isOutOfStock ? "outline" : "default"}
                      className="w-full"
                      asChild
                    >
                      <Link href={`/produk/${product.slug}`}>Lihat Produk</Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
