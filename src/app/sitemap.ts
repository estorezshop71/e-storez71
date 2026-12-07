import type { MetadataRoute } from "next";
import { getActiveProducts } from "@/lib/queries/products";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ).replace(/\/+$/, "");

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
  ];

  try {
    const activeProducts = await getActiveProducts();
    for (const product of activeProducts) {
      entries.push({
        url: `${baseUrl}/produk/${product.slug}`,
        lastModified: new Date(product.createdAt),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch (error: unknown) {
    console.error("sitemap.ts gagal memuat daftar produk:", error);
  }

  return entries;
}
