import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AdminOrderDetailClient } from "@/components/admin/order-detail-client";
import { getAdminOrderById } from "@/lib/queries/orders";

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({
  params,
}: AdminOrderDetailPageProps) {
  const { id } = await params;
  const order = await getAdminOrderById(id);

  if (!order) {
    return (
      <Card className="mx-auto max-w-xl p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-status-error-bg text-status-error">
          <AlertCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-ink-primary">
          Pesanan tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Pesanan dengan ID tersebut tidak ditemukan di daftar pesanan.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/admin/pesanan">Kembali ke Daftar Pesanan</Link>
          </Button>
        </div>
      </Card>
    );
  }

  return <AdminOrderDetailClient order={order} />;
}
