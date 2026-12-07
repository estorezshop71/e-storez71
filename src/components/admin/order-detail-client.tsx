"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  Mail,
  MapPin,
  Truck,
  XCircle,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OrderStatusBadge } from "@/components/order-status-badge";
import {
  resendOrderPaidEmailAction,
  updateOrderStatusAction,
} from "@/lib/actions/orders";
import { getPaymentMethodLabel } from "@/lib/payment";
import {
  ALLOWED_ADMIN_STATUS_TRANSITIONS,
  ORDER_STATUS_LABEL,
  getCourierLabel,
  type Order,
  type OrderStatus,
} from "@/lib/types";
import { formatBerat, formatRupiah, formatTanggalWaktu } from "@/lib/utils";

interface AdminOrderDetailClientProps {
  order: Order;
}

const ACTION_BUTTON_META: Record<
  OrderStatus,
  { label: string; description: string; variant: "default" | "destructive" }
> = {
  menunggu_pembayaran: {
    label: "Menunggu Pembayaran",
    description: "",
    variant: "default",
  },
  dibayar: {
    label: "Konfirmasi Pembayaran (Dibayar)",
    description:
      "Pastikan dana sudah diterima di rekening BCA 1661869378 atau QRIS GoPay Merchant. Status akan diubah menjadi Dibayar, stok produk dikurangi, dan email konfirmasi dikirim ke pembeli.",
    variant: "default",
  },
  dikirim: {
    label: "Tandai Dikirim",
    description:
      "Status pesanan akan diubah menjadi Dikirim. Pastikan paket sudah diserahkan ke kurir.",
    variant: "default",
  },
  selesai: {
    label: "Tandai Selesai",
    description:
      "Status pesanan akan diubah menjadi Selesai. Perubahan ini menandakan pesanan telah diterima pembeli.",
    variant: "default",
  },
  dibatalkan: {
    label: "Batalkan Pesanan",
    description:
      "Pesanan yang belum dibayar akan diubah menjadi Dibatalkan dan tidak dapat dikembalikan.",
    variant: "destructive",
  },
};

export function AdminOrderDetailClient({ order }: AdminOrderDetailClientProps) {
  const router = useRouter();
  const [status, setStatus] = React.useState<OrderStatus>(order.status);
  const [pendingNextStatus, setPendingNextStatus] =
    React.useState<OrderStatus | null>(null);
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [isSendingEmail, setIsSendingEmail] = React.useState(false);

  const allowedTransitions = ALLOWED_ADMIN_STATUS_TRANSITIONS[status];

  async function handleResendEmail() {
    setIsSendingEmail(true);
    try {
      const result = await resendOrderPaidEmailAction(order.id);
      if (!result.ok) {
        toast.error(result.error ?? "Gagal mengirim email konfirmasi.");
        return;
      }
      toast.success("Email konfirmasi pembayaran berhasil dikirim.");
      router.refresh();
    } finally {
      setIsSendingEmail(false);
    }
  }

  async function handleConfirmTransition() {
    if (!pendingNextStatus) return;

    setIsUpdating(true);
    try {
      const result = await updateOrderStatusAction(order.id, pendingNextStatus);
      if (!result.ok || !result.status) {
        toast.error(result.error ?? "Gagal memperbarui status pesanan.");
        return;
      }

      setStatus(result.status);
      toast.success(
        `Status pesanan ${order.code} diperbarui menjadi ${ORDER_STATUS_LABEL[result.status]}.`
      );
      setPendingNextStatus(null);
      router.refresh();
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/pesanan"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Daftar Pesanan
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
              {order.code}
            </h1>
            <OrderStatusBadge status={status} />
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            Dibuat pada {formatTanggalWaktu(order.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowedTransitions.map((nextStatus) => {
            const meta = ACTION_BUTTON_META[nextStatus];
            return (
              <Button
                key={nextStatus}
                type="button"
                variant={meta.variant}
                onClick={() => setPendingNextStatus(nextStatus)}
              >
                {nextStatus === "dibayar" && (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                {nextStatus === "dikirim" && (
                  <Truck className="h-4 w-4" aria-hidden="true" />
                )}
                {nextStatus === "selesai" && (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                {nextStatus === "dibatalkan" && (
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                )}
                {meta.label}
              </Button>
            );
          })}
        </div>
      </div>

      {status === "menunggu_pembayaran" && (
        <div className="rounded-[8px] border border-amber-200 bg-status-warning-bg px-4 py-3 text-sm text-status-warning">
          Setelah pembeli mengirimkan bukti transfer BCA atau QRIS melalui WhatsApp, klik Konfirmasi Pembayaran (Dibayar) untuk mengurangi stok produk dan mengirim email konfirmasi.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Rincian Barang</CardTitle>
              <CardDescription>
                Total berat pengiriman: {formatBerat(order.totalWeightGram)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="divide-y divide-border-default">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-ink-primary">
                        {item.productName}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Varian: {item.variantLabel || "-"} | Berat:{" "}
                        {formatBerat(item.weightGram)}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {item.quantity} x {formatRupiah(item.unitPrice)}
                      </p>
                    </div>
                    <p className="font-semibold tabular-nums text-ink-primary">
                      {formatRupiah(item.unitPrice * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="space-y-2 border-t border-border-default pt-4 text-sm">
                <div className="flex justify-between text-ink-secondary">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-ink-primary">
                    {formatRupiah(order.subtotal)}
                  </span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-status-success">
                    <span>Diskon ({order.discountCode})</span>
                    <span className="tabular-nums">
                      -{formatRupiah(order.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-ink-secondary">
                  <span>
                    Ongkos kirim ({getCourierLabel(order.courier)}{" "}
                    {order.courierService})
                  </span>
                  <span className="tabular-nums text-ink-primary">
                    {formatRupiah(order.shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border-default pt-3 text-base font-bold text-ink-primary">
                  <span>Total Pesanan</span>
                  <span className="tabular-nums text-brand-700">
                    {formatRupiah(order.total)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Data Pembeli &amp; Pengiriman
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-ink-secondary">
                  Nama Pembeli
                </p>
                <p className="font-semibold text-ink-primary">
                  {order.customerName}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-secondary">Email</p>
                <p className="text-ink-primary">{order.customerEmail}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-secondary">
                  Nomor WhatsApp
                </p>
                <p className="text-ink-primary">{order.customerPhone}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-secondary">
                  Alamat Pengiriman
                </p>
                <p className="text-ink-primary">{order.shippingAddress}</p>
                <p className="text-ink-secondary">{order.destinationCityName}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-secondary">Kurir</p>
                <p className="font-medium text-ink-primary">
                  {getCourierLabel(order.courier)} {order.courierService}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CreditCard
                  className="h-5 w-5 text-brand-600"
                  aria-hidden="true"
                />
                Informasi Pembayaran
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">Metode</span>
                <span className="font-semibold text-ink-primary">
                  {getPaymentMethodLabel(
                    order.paymentMethod,
                    order.paymentBank
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">Referensi Gateway</span>
                <span className="font-mono text-xs text-ink-primary">
                  {order.paymentGatewayRef ?? "-"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">Waktu Dibayar</span>
                <span className="text-ink-primary">
                  {order.paidAt
                    ? formatTanggalWaktu(order.paidAt)
                    : "Belum dibayar"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-secondary">Email Konfirmasi</span>
                <span className="text-ink-primary">
                  {order.emailSentAt
                    ? `Terkirim (${formatTanggalWaktu(order.emailSentAt)})`
                    : "Belum terkirim"}
                </span>
              </div>
              {!order.emailSentAt &&
                status !== "menunggu_pembayaran" &&
                status !== "dibatalkan" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSendingEmail}
                    onClick={handleResendEmail}
                    className="w-full"
                  >
                    {isSendingEmail ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Mengirim Email...
                      </>
                    ) : (
                      <>
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        Kirim Email Konfirmasi
                      </>
                    )}
                  </Button>
                )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog
        open={Boolean(pendingNextStatus)}
        onOpenChange={(open) => {
          if (!open && !isUpdating) setPendingNextStatus(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingNextStatus
                ? ACTION_BUTTON_META[pendingNextStatus].label
                : "Konfirmasi Perubahan Status"}
            </DialogTitle>
            <DialogDescription>
              {pendingNextStatus
                ? ACTION_BUTTON_META[pendingNextStatus].description
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isUpdating}
              onClick={() => setPendingNextStatus(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isUpdating}
              variant={
                pendingNextStatus === "dibatalkan" ? "destructive" : "default"
              }
              onClick={handleConfirmTransition}
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Menyimpan...
                </>
              ) : (
                "Ya, Perbarui Status"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
