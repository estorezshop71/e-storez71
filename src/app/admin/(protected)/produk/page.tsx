import { AdminProductsListClient } from "@/components/admin/products-list-client";
import { getAdminProducts } from "@/lib/queries/products";

interface AdminProductsPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function AdminProductsPage({
  searchParams,
}: AdminProductsPageProps) {
  const query = (await searchParams).q ?? "";
  const products = await getAdminProducts(query);

  return <AdminProductsListClient products={products} initialQuery={query} />;
}
