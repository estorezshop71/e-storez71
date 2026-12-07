"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductImage } from "@/components/product-image";
import { toggleProductActiveAction } from "@/lib/actions/products";
import { getProductTotalStock, type Product } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

interface AdminProductsListClientProps {
  products: Product[];
  initialQuery: string;
}

export function AdminProductsListClient({
  products,
  initialQuery,
}: AdminProductsListClientProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = React.useState(initialQuery);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    setSearchInput(initialQuery);
  }, [initialQuery]);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchInput.trim();
    if (trimmed) {
      router.push(`/admin/produk?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/admin/produk");
    }
  }

  function handleResetSearch() {
    setSearchInput("");
    router.push("/admin/produk");
  }

  async function handleToggleActive(product: Product) {
    setTogglingId(product.id);
    try {
      const result = await toggleProductActiveAction(
        product.id,
        !product.isActive
      );
      if (!result.ok) {
        toast.error(result.error ?? "Gagal mengubah status produk.");
        return;
      }
      toast.success(
        product.isActive
          ? `${product.name} dinonaktifkan.`
          : `${product.name} diaktifkan kembali.`
      );
      router.refresh();
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
            Daftar Produk
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Kelola produk, kategori, varian, harga, dan stok toko Anda.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/produk/baru">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Produk
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <form
              onSubmit={handleSearchSubmit}
              className="flex w-full gap-2 sm:max-w-md"
            >
              <div className="relative flex-1">
                <Label htmlFor="admin-product-search" className="sr-only">
                  Cari nama produk atau kategori
                </Label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary"
                  aria-hidden="true"
                />
                <Input
                  id="admin-product-search"
                  type="search"
                  placeholder="Cari nama produk atau kategori..."
                  value={searchInput}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    setSearchInput(nextVal);
                    if (nextVal === "" && initialQuery !== "") {
                      router.push("/admin/produk");
                    }
                  }}
                  className="pl-10"
                />
              </div>
              <Button type="submit" variant="secondary">
                Cari
              </Button>
            </form>
            <p className="text-sm text-ink-secondary">
              Menampilkan {products.length} produk
            </p>
          </div>

          {products.length === 0 ? (
            <div className="rounded-[8px] border border-border-default bg-surface-page p-10 text-center">
              <p className="text-base font-semibold text-ink-primary">
                Produk tidak ditemukan
              </p>
              <p className="mt-1 text-sm text-ink-secondary">
                {initialQuery
                  ? `Tidak ada produk yang cocok dengan kata kunci "${initialQuery}".`
                  : "Belum ada produk di katalog. Klik Tambah Produk untuk mulai menambahkan."}
              </p>
              {initialQuery && (
                <div className="mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetSearch}
                  >
                    Tampilkan Semua Produk
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produk</TableHead>
                      <TableHead>Kategori</TableHead>
                      <TableHead>Harga</TableHead>
                      <TableHead>Total Stok</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => {
                      const totalStock = getProductTotalStock(product);
                      return (
                        <TableRow key={product.id} className="hover:bg-surface-page">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <ProductImage
                                src={product.imageUrl}
                                alt={product.name}
                                sizes="48px"
                                className="h-12 w-12 shrink-0 rounded-[8px] border border-border-default"
                              />
                              <div>
                                <p className="font-semibold text-ink-primary">
                                  {product.name}
                                </p>
                                <p className="text-xs text-ink-secondary">
                                  {product.variants.length} varian | /{product.slug}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{product.category}</TableCell>
                          <TableCell className="font-semibold tabular-nums">
                            {formatRupiah(product.price)}
                          </TableCell>
                          <TableCell>
                            <span
                              className={
                                totalStock === 0
                                  ? "font-semibold text-status-error tabular-nums"
                                  : "font-semibold text-ink-primary tabular-nums"
                              }
                            >
                              {totalStock}
                            </span>
                          </TableCell>
                          <TableCell>
                            {product.isActive ? (
                              <Badge variant="success">Aktif</Badge>
                            ) : (
                              <Badge variant="neutral">Nonaktif</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={togglingId === product.id}
                                onClick={() => handleToggleActive(product)}
                              >
                                {product.isActive ? "Nonaktifkan" : "Aktifkan"}
                              </Button>
                              <Button variant="outline" size="sm" asChild>
                                <Link href={`/admin/produk/${product.id}`}>
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  Ubah
                                </Link>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {products.map((product) => {
                  const totalStock = getProductTotalStock(product);
                  return (
                    <div
                      key={product.id}
                      className="rounded-[8px] border border-border-default p-4"
                    >
                      <div className="flex items-start gap-3">
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.name}
                          sizes="56px"
                          className="h-14 w-14 shrink-0 rounded-[8px] border border-border-default"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold text-ink-primary">
                              {product.name}
                            </p>
                            {product.isActive ? (
                              <Badge variant="success">Aktif</Badge>
                            ) : (
                              <Badge variant="neutral">Nonaktif</Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {product.category} | {product.variants.length} varian
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-default pt-3">
                        <div className="text-sm">
                          <span className="font-bold tabular-nums text-ink-primary">
                            {formatRupiah(product.price)}
                          </span>
                          <span className="ml-2 text-xs text-ink-secondary">
                            Stok: {totalStock}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={togglingId === product.id}
                            onClick={() => handleToggleActive(product)}
                          >
                            {product.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </Button>
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/admin/produk/${product.id}`}>Ubah</Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
