"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Minus, Plus, ShoppingCart, Weight } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductImage } from "@/components/product-image";
import { useCart } from "@/components/cart-provider";
import {
  formatVariantLabel,
  getProductPriceRange,
  getProductTotalStock,
  getVariantPrice,
  type Product,
} from "@/lib/types";
import { cn, formatBerat, formatRupiah } from "@/lib/utils";

interface ProductDetailClientProps {
  product: Product;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const { addItem } = useCart();
  const totalStock = getProductTotalStock(product);
  const isAllOutOfStock = totalStock === 0;

  const firstAvailableVariant =
    product.variants.find((variant) => variant.stock > 0) ??
    product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = React.useState<string>(
    firstAvailableVariant?.id ?? ""
  );
  const [quantity, setQuantity] = React.useState<number>(1);
  const [quantityWarning, setQuantityWarning] = React.useState<string>("");

  const selectedVariant =
    product.variants.find((variant) => variant.id === selectedVariantId) ??
    firstAvailableVariant;

  const maxStock = selectedVariant?.stock ?? 0;
  const activePrice = getVariantPrice(product.price, selectedVariant);
  const priceRange = getProductPriceRange(product);
  const hasMultipleVariantPrices = priceRange.min !== priceRange.max;

  function handleSelectVariant(variantId: string) {
    const target = product.variants.find((v) => v.id === variantId);
    if (!target || target.stock === 0) return;
    setSelectedVariantId(variantId);
    setQuantityWarning("");
    setQuantity((prev) => Math.max(1, Math.min(prev, target.stock)));
  }

  function handleQuantityChange(nextValue: number) {
    if (!selectedVariant || selectedVariant.stock === 0) return;
    if (Number.isNaN(nextValue) || nextValue < 1) {
      setQuantity(1);
      setQuantityWarning("");
      return;
    }
    if (nextValue > selectedVariant.stock) {
      setQuantity(selectedVariant.stock);
      setQuantityWarning(`Stok tersisa hanya ${selectedVariant.stock}.`);
      return;
    }
    setQuantity(nextValue);
    setQuantityWarning("");
  }

  function handleAddToCart() {
    if (!selectedVariant || selectedVariant.stock === 0) return;
    const result = addItem({
      slug: product.slug,
      variantId: selectedVariant.id,
      quantity,
      maxStock: selectedVariant.stock,
      productName: product.name,
      variantLabel: formatVariantLabel(selectedVariant),
    });
    if (result.ok) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center justify-between gap-3"
      >
        <ol className="flex flex-wrap items-center gap-2 text-sm text-ink-secondary">
          <li>
            <Link href="/" className="hover:text-brand-700">
              Katalog
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>{product.category}</li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-ink-primary">{product.name}</li>
        </ol>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Katalog
        </Link>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Card className="overflow-hidden">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="aspect-[4/3] w-full"
            />
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{product.category}</Badge>
              {isAllOutOfStock ? (
                <Badge variant="error">Stok Habis</Badge>
              ) : (
                <Badge variant="default">Tersedia</Badge>
              )}
            </div>
            <h1 className="text-[28px] font-bold leading-tight text-ink-primary sm:text-[32px]">
              {product.name}
            </h1>
            <p className="text-2xl font-bold tabular-nums text-brand-700">
              {formatRupiah(activePrice)}
            </p>
          </div>

          <div className="space-y-2 border-y border-border-default py-4">
            <h2 className="text-sm font-semibold text-ink-primary">
              Deskripsi Produk
            </h2>
            <p className="max-w-[70ch] whitespace-pre-line text-base leading-relaxed text-ink-secondary">
              {product.description}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-ink-primary">
                Pilih Varian
              </span>
              {selectedVariant && (
                <span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary">
                  <Weight className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                  Berat: {formatBerat(selectedVariant.weightGram)}
                </span>
              )}
            </div>

            <div
              role="radiogroup"
              aria-label="Pilihan varian produk"
              className="flex flex-wrap gap-2.5"
            >
              {product.variants.map((variant) => {
                const label = formatVariantLabel(variant);
                const isSelected = selectedVariant?.id === variant.id;
                const isUnavailable = variant.stock === 0;

                return (
                  <button
                    key={variant.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isUnavailable}
                    onClick={() => handleSelectVariant(variant.id)}
                    className={cn(
                      "rounded-[8px] border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                      isSelected && !isUnavailable
                        ? "border-brand-600 bg-brand-50 text-brand-900"
                        : "border-border-default bg-surface-card text-ink-primary hover:bg-surface-page"
                    )}
                  >
                    <span>{label}</span>
                    {hasMultipleVariantPrices && !isUnavailable && (
                      <span className="ml-1.5 text-xs font-semibold text-brand-700 tabular-nums">
                        ({formatRupiah(getVariantPrice(product.price, variant))})
                      </span>
                    )}
                    {isUnavailable && (
                      <span className="ml-1.5 text-xs text-status-error">
                        (Habis)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="quantity-input">Jumlah</Label>
              <span className="text-sm text-ink-secondary">
                Stok tersisa:{" "}
                <strong className="font-semibold text-ink-primary tabular-nums">
                  {maxStock}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Kurangi jumlah"
                disabled={isAllOutOfStock || quantity <= 1}
                onClick={() => handleQuantityChange(quantity - 1)}
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Input
                id="quantity-input"
                type="number"
                min={1}
                max={Math.max(1, maxStock)}
                value={isAllOutOfStock ? 0 : quantity}
                disabled={isAllOutOfStock}
                aria-describedby={quantityWarning ? "quantity-error" : undefined}
                aria-invalid={Boolean(quantityWarning)}
                onChange={(event) =>
                  handleQuantityChange(Number.parseInt(event.target.value, 10))
                }
                className="w-24 text-center tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Tambah jumlah"
                disabled={isAllOutOfStock || quantity >= maxStock}
                onClick={() => handleQuantityChange(quantity + 1)}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {quantityWarning && (
              <p
                id="quantity-error"
                role="alert"
                className="text-sm font-medium text-status-error"
              >
                {quantityWarning}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Button
              type="button"
              size="lg"
              disabled={
                isAllOutOfStock || !selectedVariant || selectedVariant.stock === 0
              }
              onClick={handleAddToCart}
              className="flex-1"
            >
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              {isAllOutOfStock ? "Stok Habis" : "Tambah ke Keranjang"}
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link href="/keranjang">Lihat Keranjang</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
