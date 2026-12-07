import type { Metadata } from "next";
import Link from "next/link";
import { PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductDetailClient } from "@/components/product-detail-client";
import { getActiveProductBySlug } from "@/lib/queries/products";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);

  if (!product) {
    return {
      title: "Produk tidak ditemukan | E-Storez71",
      robots: { index: false, follow: false },
    };
  }

  const summary =
    product.description.length > 155
      ? `${product.description.slice(0, 152)}...`
      : product.description;

  return {
    title: `${product.name} | E-Storez71`,
    description: summary,
    openGraph: {
      title: `${product.name} | E-Storez71`,
      description: summary,
      images: product.imageUrl ? [{ url: product.imageUrl }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Card className="p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-ink-secondary">
            <PackageX className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary">
            Produk tidak ditemukan
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Produk yang Anda cari sudah tidak aktif atau tidak tersedia di katalog kami.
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

  return <ProductDetailClient product={product} />;
}
