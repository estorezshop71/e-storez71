import { AdminOrdersListClient } from "@/components/admin/orders-list-client";
import { getAdminOrders } from "@/lib/queries/orders";

export default async function AdminOrdersPage() {
  const orders = await getAdminOrders();
  return <AdminOrdersListClient orders={orders} />;
}
