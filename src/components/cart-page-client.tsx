"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProductImage } from "@/components/product-image";
import { useCart } from "@/components/cart-provider";
import { formatBerat, formatRupiah } from "@/lib/utils";

export function CartPageClient() {
  const {
    resolvedItems,
    totalItemCount,
    subtotal,
    totalWeightGram,
    isHydrated,
    isSyncing,
    removedNotice,
    clearRemovedNotice,
    refreshCartFromServer,
    updateQuantity,
    removeItem,
  } = useCart();

  React.useEffect(() => {
    void refreshCartFromServer();
  }, [refreshCartFromServer]);

  function handleStep(slug: string, variantId: string, nextQuantity: number) {
    const result = updateQuantity(slug, variantId, nextQuantity);
    if (!result.ok && result.message) {
      toast.error(result.message);
    }
  }

  function handleRemove(slug: string, variantId: string, productName: string) {
    removeItem(slug, variantId);
    toast.success(`${productName} dihapus dari keranjang.`);
  }

  if (!isHydrated || (isSyncing && resolvedItems.length === 0)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Card className="p-10 text-center">
          <Loader2
            className="mx-auto mb-3 h-7 w-7 animate-spin text-brand-600"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-ink-secondary">
            Memuat harga dan stok terbaru keranjang Anda...
          </p>
        </Card>
      </div>
    );
  }

  if (resolvedItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 space-y-4">
        {removedNotice && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-[8px] border border-amber-200 bg-status-warning-bg p-4 text-sm text-status-warning"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{removedNotice}</span>
            </div>
            <button
              type="button"
              onClick={clearRemovedNotice}
              className="text-xs font-semibold underline cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
        <Card className="p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <ShoppingCart className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary">
            Keranjang Belanja
          </h1>
          <p className="mt-2 text-base text-ink-secondary">
            Keranjang Anda masih kosong. Pilih produk dari katalog.
          </p>
          <div className="mt-6">
            <Button asChild>
              <Link href="/">Kembali ke Katalog</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
          Keranjang Belanja
        </h1>
        <p className="text-sm text-ink-secondary">
          {totalItemCount} barang | Total berat {formatBerat(totalWeightGram)}
        </p>
      </div>

      {removedNotice && (
        <div
          role="status"
          className="mb-5 flex items-start justify-between gap-3 rounded-[8px] border border-amber-200 bg-status-warning-bg p-4 text-sm text-status-warning"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{removedNotice}</span>
          </div>
          <button
            type="button"
            onClick={clearRemovedNotice}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-8">
          {resolvedItems.map((item) => (
            <Card key={`${item.slug}-${item.variantId}`} className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                <Link
                  href={`/produk/${item.slug}`}
                  className="shrink-0 overflow-hidden rounded-[8px] border border-border-default"
                >
                  <ProductImage
                    src={item.productImageUrl}
                    alt={item.productName}
                    sizes="112px"
                    className="h-28 w-full sm:w-28"
                  />
                </Link>

                <div className="flex flex-1 flex-col justify-between gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/produk/${item.slug}`}
                        className="text-base font-semibold text-ink-primary hover:text-brand-700"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 text-sm text-ink-secondary">
                        Varian: {item.variantLabel} | {formatBerat(item.weightGram)}
                      </p>
                      <p className="mt-1 text-sm font-medium tabular-nums text-ink-secondary">
                        {formatRupiah(item.unitPrice)} / buah
                      </p>
                    </div>

                    <p className="text-base font-bold tabular-nums text-ink-primary">
                      {formatRupiah(item.lineTotal)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-3">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        aria-label={`Kurangi jumlah ${item.productName}`}
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          handleStep(item.slug, item.variantId, item.quantity - 1)
                        }
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <span
                        aria-label={`Jumlah ${item.productName}`}
                        className="min-w-10 text-center text-sm font-semibold tabular-nums text-ink-primary"
                      >
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        aria-label={`Tambah jumlah ${item.productName}`}
                        disabled={item.quantity >= item.stock}
                        onClick={() =>
                          handleStep(item.slug, item.variantId, item.quantity + 1)
                        }
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <span className="ml-1 text-xs text-ink-secondary">
                        Stok: {item.stock}
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-status-error hover:bg-status-error-bg hover:text-status-error"
                      onClick={() =>
                        handleRemove(item.slug, item.variantId, item.productName)
                      }
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Hapus
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="lg:col-span-4 lg:sticky lg:top-24">
          <CardHeader>
            <CardTitle>Ringkasan Belanja</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between text-ink-secondary">
              <span>Total barang ({totalItemCount})</span>
              <span className="font-medium tabular-nums text-ink-primary">
                {formatRupiah(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-ink-secondary">
              <span>Perkiraan berat</span>
              <span className="font-medium tabular-nums text-ink-primary">
                {formatBerat(totalWeightGram)}
              </span>
            </div>
            <div className="border-t border-border-default pt-3">
              <div className="flex items-center justify-between text-base font-bold text-ink-primary">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(subtotal)}</span>
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                Ongkos kirim dan kode diskon dihitung di halaman checkout.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button size="lg" className="w-full" asChild>
              <Link href="/checkout">
                Lanjut ke Checkout
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="outline" className="w-full" asChild>
              <Link href="/">Lanjut Belanja</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
