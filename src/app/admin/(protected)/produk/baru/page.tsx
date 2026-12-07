import { ProductFormClient } from "@/components/admin/product-form-client";
import { getAllCategoryNames } from "@/lib/queries/products";

export default async function AdminNewProductPage() {
  const categories = await getAllCategoryNames();
  return <ProductFormClient mode="create" categories={categories} />;
}
