import { AdminDiscountsClient } from "@/components/admin/discounts-client";
import { getAdminDiscounts } from "@/lib/queries/discounts";

export default async function AdminDiscountsPage() {
  const discounts = await getAdminDiscounts();
  return <AdminDiscountsClient initialDiscounts={discounts} />;
}
