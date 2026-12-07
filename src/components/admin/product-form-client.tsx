"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProductImage } from "@/components/product-image";
import {
  createProductAction,
  updateProductAction,
} from "@/lib/actions/products";
import type { Product } from "@/lib/types";
import { slugify } from "@/lib/utils";

interface VariantDraft {
  id: string;
  persistedId?: string;
  size: string;
  dimension: string;
  price: string;
  weightGram: string;
  stock: string;
}

interface ProductFormErrors {
  name?: string;
  slug?: string;
  category?: string;
  price?: string;
  image?: string;
  variants?: string;
  variantRows?: Record<string, string>;
  server?: string;
}

interface ProductFormClientProps {
  mode: "create" | "edit";
  categories: string[];
  initialProduct?: Product;
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024;

export function ProductFormClient({
  mode,
  categories,
  initialProduct,
}: ProductFormClientProps) {
  const router = useRouter();

  const [name, setName] = React.useState(initialProduct?.name ?? "");
  const [slug, setSlug] = React.useState(initialProduct?.slug ?? "");
  const [slugEditedManually, setSlugEditedManually] = React.useState(
    mode === "edit"
  );
  const [categoryMode, setCategoryMode] = React.useState<"existing" | "new">(
    categories.length > 0 ? "existing" : "new"
  );
  const [selectedCategory, setSelectedCategory] = React.useState(
    initialProduct?.category ?? ""
  );
  const [newCategoryName, setNewCategoryName] = React.useState("");
  const [description, setDescription] = React.useState(
    initialProduct?.description ?? ""
  );
  const [price, setPrice] = React.useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [isActive, setIsActive] = React.useState(
    initialProduct?.isActive ?? true
  );
  const [imagePreview, setImagePreview] = React.useState<string | null>(
    initialProduct?.imageUrl ?? null
  );
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [removeImage, setRemoveImage] = React.useState(false);

  const [variants, setVariants] = React.useState<VariantDraft[]>(() => {
    if (initialProduct && initialProduct.variants.length > 0) {
      return initialProduct.variants.map((variant) => ({
        id: variant.id,
        persistedId: variant.id,
        size: variant.size,
        dimension: variant.dimension,
        price: variant.price !== null ? String(variant.price) : "",
        weightGram: String(variant.weightGram),
        stock: String(variant.stock),
      }));
    }
    return [
      {
        id: "draft-1",
        size: "",
        dimension: "",
        price: "",
        weightGram: "300",
        stock: "10",
      },
    ];
  });

  const [errors, setErrors] = React.useState<ProductFormErrors>({});
  const [isSaving, setIsSaving] = React.useState(false);

  function handleNameChange(value: string) {
    setName(value);
    if (!slugEditedManually) {
      setSlug(slugify(value));
    }
    setErrors((prev) => ({ ...prev, name: undefined, server: undefined }));
  }

  function handleImageSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: "Format gambar harus JPG, PNG, atau WEBP.",
      }));
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: "Ukuran gambar maksimal 2 MB.",
      }));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setImagePreview(previewUrl);
    setRemoveImage(false);
    setErrors((prev) => ({ ...prev, image: undefined }));
  }

  function handleRemoveImage() {
    setSelectedFile(null);
    setImagePreview(null);
    setRemoveImage(true);
  }

  function handleAddVariant() {
    setVariants((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}-${prev.length + 1}`,
        size: "",
        dimension: "",
        price: "",
        weightGram: "250",
        stock: "0",
      },
    ]);
  }

  function handleUpdateVariant(
    id: string,
    field: keyof Omit<VariantDraft, "id" | "persistedId">,
    value: string
  ) {
    setVariants((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
    setErrors((prev) => {
      if (!prev.variantRows?.[id] && !prev.variants) return prev;
      const nextRows = { ...(prev.variantRows ?? {}) };
      delete nextRows[id];
      return { ...prev, variants: undefined, variantRows: nextRows };
    });
  }

  function handleRemoveVariant(id: string) {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((row) => row.id !== id));
  }

  function validate(): ProductFormErrors {
    const nextErrors: ProductFormErrors = {};
    if (name.trim().length < 2) {
      nextErrors.name = "Nama produk wajib diisi minimal 2 karakter.";
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())) {
      nextErrors.slug = "Slug hanya boleh huruf kecil, angka, dan tanda hubung.";
    }

    const activeCategory =
      categoryMode === "existing"
        ? selectedCategory.trim()
        : newCategoryName.trim();
    if (!activeCategory) {
      nextErrors.category = "Kategori wajib dipilih";
    } else if (activeCategory.length < 2 || activeCategory.length > 50) {
      nextErrors.category = "Nama kategori harus 2 sampai 50 karakter.";
    }

    const parsedPrice = Number(price);
    if (!Number.isInteger(parsedPrice) || parsedPrice < 1) {
      nextErrors.price = "Harga harus berupa bilangan bulat minimal Rp1.";
    }

    if (variants.length === 0) {
      nextErrors.variants = "Produk wajib memiliki minimal 1 varian.";
    } else {
      const seenKeys = new Set<string>();
      const rowErrors: Record<string, string> = {};

      for (const row of variants) {
        const sizeClean = row.size.trim();
        const dimClean = row.dimension.trim();
        const priceTrim = row.price.trim();
        const priceVal = priceTrim ? Number(priceTrim) : null;
        const weightVal = Number(row.weightGram);
        const stockVal = Number(row.stock);

        if (!sizeClean && !dimClean) {
          rowErrors[row.id] = "Isi minimal salah satu antara ukuran atau size.";
          continue;
        }
        if (priceVal !== null && (!Number.isInteger(priceVal) || priceVal < 1)) {
          rowErrors[row.id] = "Harga varian harus bilangan bulat minimal Rp1.";
          continue;
        }
        if (!Number.isInteger(weightVal) || weightVal < 1) {
          rowErrors[row.id] = "Berat minimal 1 gram";
          continue;
        }
        if (!Number.isInteger(stockVal) || stockVal < 0) {
          rowErrors[row.id] = "Stok minimal 0";
          continue;
        }

        const key = `${sizeClean.toLowerCase()}::${dimClean.toLowerCase()}`;
        if (seenKeys.has(key)) {
          rowErrors[row.id] = "Varian ini sudah ada";
        } else {
          seenKeys.add(key);
        }
      }

      if (Object.keys(rowErrors).length > 0) {
        nextErrors.variantRows = rowErrors;
      }
    }

    return nextErrors;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      toast.error("Periksa kembali kolom formulir produk yang masih salah.");
      return;
    }

    const activeCategory =
      categoryMode === "existing"
        ? selectedCategory.trim()
        : newCategoryName.trim();

    const formData = new FormData();
    formData.set("name", name.trim());
    formData.set("slug", slug.trim().toLowerCase());
    formData.set("categoryName", activeCategory);
    formData.set("description", description.trim());
    formData.set("price", String(Number(price)));
    formData.set("isActive", String(isActive));
    formData.set("removeImage", String(removeImage));
    formData.set(
      "variants",
      JSON.stringify(
        variants.map((row) => ({
          id: row.persistedId,
          size: row.size.trim(),
          dimension: row.dimension.trim(),
          price: row.price.trim() ? Number(row.price.trim()) : null,
          weightGram: Number(row.weightGram),
          stock: Number(row.stock),
        }))
      )
    );

    if (selectedFile) {
      formData.set("image", selectedFile);
    }

    setIsSaving(true);
    try {
      const result =
        mode === "create"
          ? await createProductAction(formData)
          : await updateProductAction(initialProduct!.id, formData);

      if (!result.ok) {
        const message = result.error ?? "Gagal menyimpan produk.";
        setErrors((prev) => ({ ...prev, server: message }));
        toast.error(message);
        return;
      }

      toast.success("Produk berhasil disimpan.");
      router.push("/admin/produk");
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/produk"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Daftar Produk
          </Link>
          <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
            {mode === "create" ? "Tambah Produk" : "Ubah Produk"}
          </h1>
        </div>
      </div>

      {errors.server && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[8px] border border-red-200 bg-status-error-bg p-4 text-sm text-status-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errors.server}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Informasi Produk</CardTitle>
                <CardDescription>
                  Data dasar produk yang tampil di katalog dan halaman detail.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-name">Nama Produk</Label>
                  <Input
                    id="prod-name"
                    placeholder="Contoh: Tumbler Stainless 500ml"
                    value={name}
                    onChange={(event) => handleNameChange(event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "err-prod-name" : undefined}
                  />
                  {errors.name && (
                    <p id="err-prod-name" role="alert" className="text-sm text-status-error">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="prod-slug">Slug URL</Label>
                    <Input
                      id="prod-slug"
                      placeholder="tumbler-stainless-500ml"
                      value={slug}
                      onChange={(event) => {
                        setSlugEditedManually(true);
                        setSlug(event.target.value.toLowerCase());
                        setErrors((prev) => ({ ...prev, slug: undefined }));
                      }}
                      aria-invalid={Boolean(errors.slug)}
                      aria-describedby={errors.slug ? "err-prod-slug" : undefined}
                    />
                    {errors.slug && (
                      <p id="err-prod-slug" role="alert" className="text-sm text-status-error">
                        {errors.slug}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="prod-price">Harga (Rupiah)</Label>
                    <Input
                      id="prod-price"
                      type="number"
                      min={1}
                      step={1}
                      placeholder="85000"
                      value={price}
                      onChange={(event) => {
                        setPrice(event.target.value);
                        setErrors((prev) => ({ ...prev, price: undefined }));
                      }}
                      aria-invalid={Boolean(errors.price)}
                      aria-describedby={errors.price ? "err-prod-price" : undefined}
                    />
                    {errors.price && (
                      <p id="err-prod-price" role="alert" className="text-sm text-status-error">
                        {errors.price}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label htmlFor="prod-category">Kategori</Label>
                    {categories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCategoryMode((prev) =>
                            prev === "existing" ? "new" : "existing"
                          );
                          setErrors((prev) => ({ ...prev, category: undefined }));
                        }}
                        className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                      >
                        {categoryMode === "existing"
                          ? "Buat kategori baru"
                          : "Pilih kategori yang ada"}
                      </button>
                    )}
                  </div>

                  {categoryMode === "existing" && categories.length > 0 ? (
                    <select
                      id="prod-category"
                      value={selectedCategory}
                      onChange={(event) => {
                        setSelectedCategory(event.target.value);
                        setErrors((prev) => ({ ...prev, category: undefined }));
                      }}
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={errors.category ? "err-prod-cat" : undefined}
                      className="flex h-11 w-full rounded-[8px] border border-border-default bg-surface-card px-3.5 text-base text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-600"
                    >
                      <option value="">Pilih kategori</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="prod-category"
                      placeholder="Ketik nama kategori baru (2 sampai 50 karakter)"
                      value={newCategoryName}
                      onChange={(event) => {
                        setNewCategoryName(event.target.value);
                        setErrors((prev) => ({ ...prev, category: undefined }));
                      }}
                      aria-invalid={Boolean(errors.category)}
                      aria-describedby={errors.category ? "err-prod-cat" : undefined}
                    />
                  )}
                  {errors.category && (
                    <p id="err-prod-cat" role="alert" className="text-sm text-status-error">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prod-description">Deskripsi Produk</Label>
                  <Textarea
                    id="prod-description"
                    rows={4}
                    placeholder="Jelaskan bahan, ukuran, dan keunggulan utama produk."
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">Varian, Berat, &amp; Stok</CardTitle>
                  <CardDescription>
                    Minimal 1 varian per produk. Berat dalam gram minimal 1, stok minimal 0.
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddVariant}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Tambah Varian
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {errors.variants && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-[8px] border border-red-200 bg-status-error-bg p-3 text-sm text-status-error"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{errors.variants}</span>
                  </div>
                )}

                {variants.map((variant, index) => {
                  const rowError = errors.variantRows?.[variant.id];
                  return (
                    <div
                      key={variant.id}
                      className="space-y-3 rounded-[8px] border border-border-default bg-surface-page p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink-primary">
                          Varian {index + 1}
                        </span>
                        {variants.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-status-error hover:bg-status-error-bg hover:text-status-error"
                            onClick={() => handleRemoveVariant(variant.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Hapus
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="space-y-1">
                          <Label htmlFor={`var-size-${variant.id}`}>Size</Label>
                          <Input
                            id={`var-size-${variant.id}`}
                            placeholder="M, L, 500ml"
                            value={variant.size}
                            onChange={(event) =>
                              handleUpdateVariant(
                                variant.id,
                                "size",
                                event.target.value
                              )
                            }
                          />
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`var-dim-${variant.id}`}>Ukuran / Tipe</Label>
                          <Input
                            id={`var-dim-${variant.id}`}
                            placeholder="Reguler, 35x40 cm"
                            value={variant.dimension}
                            onChange={(event) =>
                              handleUpdateVariant(
                                variant.id,
                                "dimension",
                                event.target.value
                              )
                            }
                          />
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`var-price-${variant.id}`}>Harga (opsional)</Label>
                          <Input
                            id={`var-price-${variant.id}`}
                            type="number"
                            min={1}
                            step={1}
                            placeholder={price || "Ikuti harga dasar"}
                            value={variant.price}
                            onChange={(event) =>
                              handleUpdateVariant(
                                variant.id,
                                "price",
                                event.target.value
                              )
                            }
                          />
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`var-weight-${variant.id}`}>Berat (gram)</Label>
                          <Input
                            id={`var-weight-${variant.id}`}
                            type="number"
                            min={1}
                            step={1}
                            value={variant.weightGram}
                            onChange={(event) =>
                              handleUpdateVariant(
                                variant.id,
                                "weightGram",
                                event.target.value
                              )
                            }
                          />
                        </div>

                        <div className="space-y-1">
                          <Label htmlFor={`var-stock-${variant.id}`}>Stok</Label>
                          <Input
                            id={`var-stock-${variant.id}`}
                            type="number"
                            min={0}
                            step={1}
                            value={variant.stock}
                            onChange={(event) =>
                              handleUpdateVariant(
                                variant.id,
                                "stock",
                                event.target.value
                              )
                            }
                          />
                        </div>
                      </div>

                      {rowError && (
                        <p role="alert" className="text-sm font-medium text-status-error">
                          {rowError}
                        </p>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Gambar Produk</CardTitle>
                <CardDescription>
                  Diunggah ke Bunny Storage. Format JPG, PNG, atau WEBP maksimal 2 MB.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="overflow-hidden rounded-[8px] border border-border-default">
                  <ProductImage
                    src={imagePreview}
                    alt={name || "Preview gambar produk"}
                    className="aspect-[4/3] w-full"
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="prod-image"
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-border-default bg-surface-card px-4 text-sm font-semibold text-ink-primary hover:bg-surface-page"
                  >
                    <ImagePlus className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    Pilih Gambar
                  </Label>
                  <input
                    id="prod-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    className="sr-only"
                    aria-describedby={errors.image ? "err-prod-image" : undefined}
                  />

                  {imagePreview && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-full text-status-error hover:bg-status-error-bg hover:text-status-error"
                      onClick={handleRemoveImage}
                    >
                      Hapus Gambar
                    </Button>
                  )}

                  {errors.image && (
                    <p id="err-prod-image" role="alert" className="text-sm text-status-error">
                      {errors.image}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Status Publikasi</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="flex cursor-pointer items-start gap-3 rounded-[8px] border border-border-default p-3.5">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(event) => setIsActive(event.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border-default accent-brand-700"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-ink-primary">
                      Produk Aktif
                    </span>
                    <span className="block text-xs text-ink-secondary">
                      Produk aktif tampil di katalog publik. Nonaktifkan untuk menyembunyikan sementara.
                    </span>
                  </div>
                </label>

                <div className="flex flex-col gap-2 pt-2">
                  <Button type="submit" size="lg" disabled={isSaving} className="w-full">
                    {isSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Menyimpan...
                      </>
                    ) : (
                      "Simpan Produk"
                    )}
                  </Button>
                  <Button variant="outline" className="w-full" asChild>
                    <Link href="/admin/produk">Batal</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
