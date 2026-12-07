import Link from "next/link";
import { PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductFormClient } from "@/components/admin/product-form-client";
import {
  getAdminProductById,
  getAllCategoryNames,
} from "@/lib/queries/products";

interface AdminEditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditProductPage({
  params,
}: AdminEditProductPageProps) {
  const { id } = await params;
  const [product, categories] = await Promise.all([
    getAdminProductById(id),
    getAllCategoryNames(),
  ]);

  if (!product) {
    return (
      <Card className="mx-auto max-w-xl p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-ink-secondary">
          <PackageX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-ink-primary">
          Produk tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Produk dengan ID tersebut tidak tersedia di daftar produk.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/admin/produk">Kembali ke Daftar Produk</Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <ProductFormClient
      mode="edit"
      categories={categories}
      initialProduct={product}
    />
  );
}
