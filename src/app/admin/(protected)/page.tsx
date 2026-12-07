import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  ShoppingCart,
  Tag,
  Truck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { getAdminDashboardSummary } from "@/lib/queries/orders";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/utils";

const STATUS_SUMMARY_CONFIG: {
  status: OrderStatus;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}[] = [
  {
    status: "menunggu_pembayaran",
    icon: Clock,
    accentClass: "bg-status-warning-bg text-status-warning",
  },
  {
    status: "dibayar",
    icon: CheckCircle2,
    accentClass: "bg-brand-50 text-status-success",
  },
  {
    status: "dikirim",
    icon: Truck,
    accentClass: "bg-brand-50 text-brand-700",
  },
  {
    status: "selesai",
    icon: CheckCircle2,
    accentClass: "bg-brand-50 text-status-success",
  },
  {
    status: "dibatalkan",
    icon: XCircle,
    accentClass: "bg-status-neutral-bg text-status-neutral",
  },
];

export default async function AdminDashboardPage() {
  const summary = await getAdminDashboardSummary();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
            Dashboard Admin
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Ringkasan jumlah pesanan berdasarkan status dan pintasan pengelolaan toko.
          </p>
        </div>
        <Button asChild>
          <Link href="/admin/produk/baru">Tambah Produk</Link>
        </Button>
      </div>

      <section aria-label="Ringkasan pesanan per status">
        <h2 className="mb-3 text-base font-semibold text-ink-primary">
          Pesanan Berdasarkan Status
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {STATUS_SUMMARY_CONFIG.map(({ status, icon: Icon, accentClass }) => (
            <Card key={status} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                    {ORDER_STATUS_LABEL[status]}
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums text-ink-primary">
                    {summary.countsByStatus[status]}
                  </p>
                </div>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] ${accentClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section
        aria-label="Menu pengelolaan toko"
        className="grid grid-cols-1 gap-4 md:grid-cols-12"
      >
        <Card className="flex flex-col justify-between p-6 md:col-span-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-brand-700">
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              <span className="text-sm font-semibold">Pengelolaan Pesanan</span>
            </div>
            <h2 className="text-xl font-bold text-ink-primary">
              {summary.totalOrders} Total Pesanan Tercatat
            </h2>
            <p className="text-sm text-ink-secondary">
              Pantau pesanan masuk, periksa rincian pengiriman, dan perbarui status dari Dibayar ke Dikirim hingga Selesai.
            </p>
          </div>
          <div className="mt-5">
            <Button asChild>
              <Link href="/admin/pesanan">
                Kelola Pesanan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-6">
          <Card className="flex flex-col justify-between p-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-brand-700">
                <Package className="h-4 w-4" aria-hidden="true" />
                <span className="text-sm font-semibold">Produk &amp; Stok</span>
              </div>
              <p className="text-2xl font-bold tabular-nums text-ink-primary">
                {summary.activeProductsCount} aktif
              </p>
              <p className="text-xs text-ink-secondary">
                Dari total {summary.totalProductsCount} produk di katalog admin.
              </p>
            </div>
            <div className="mt-4">
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/produk">Kelola Produk</Link>
              </Button>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-brand-700">
                <Tag className="h-4 w-4" aria-hidden="true" />
                <span className="text-sm font-semibold">Kode Diskon</span>
              </div>
              <p className="text-2xl font-bold tabular-nums text-ink-primary">
                {summary.activeDiscountsCount} aktif
              </p>
              <p className="text-xs text-ink-secondary">
                Atur potongan persen atau nominal untuk halaman checkout.
              </p>
            </div>
            <div className="mt-4">
              <Button variant="outline" size="sm" asChild>
                <Link href="/admin/diskon">Kelola Diskon</Link>
              </Button>
            </div>
          </Card>
        </div>
      </section>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Pesanan Terbaru</CardTitle>
            <CardDescription>
              Lima pesanan terakhir yang masuk ke toko.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/pesanan">Lihat Semua Pesanan</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {summary.recentOrders.length === 0 ? (
            <div className="rounded-[8px] border border-border-default bg-surface-page p-8 text-center">
              <p className="text-sm font-semibold text-ink-primary">
                Belum ada pesanan masuk
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Pesanan dari pelanggan akan muncul otomatis di sini setelah checkout.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode Pesanan</TableHead>
                      <TableHead>Pembeli</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.recentOrders.map((order) => (
                      <TableRow key={order.id} className="hover:bg-surface-page">
                        <TableCell className="font-semibold">
                          {order.code}
                        </TableCell>
                        <TableCell>{order.customerName}</TableCell>
                        <TableCell className="text-ink-secondary">
                          {formatTanggal(order.createdAt)}
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums">
                          {formatRupiah(order.total)}
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={order.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/admin/pesanan/${order.id}`}>
                              Detail
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {summary.recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-[8px] border border-border-default p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink-primary">
                          {order.code}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {order.customerName} | {formatTanggal(order.createdAt)}
                        </p>
                      </div>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-border-default pt-3">
                      <span className="text-sm font-bold tabular-nums text-ink-primary">
                        {formatRupiah(order.total)}
                      </span>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/pesanan/${order.id}`}>Detail</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
