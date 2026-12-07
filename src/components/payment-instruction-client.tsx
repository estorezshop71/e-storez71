"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MessageCircle,
  QrCode,
  RefreshCw,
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
import { OrderStatusBadge } from "@/components/order-status-badge";
import {
  buildWhatsAppConfirmationUrl,
  DIRECT_TRANSFER_BANK,
  getPaymentMethodLabel,
  QRIS_STATIC_INFO,
  STORE_WHATSAPP,
} from "@/lib/payment";
import { getCourierLabel, type PublicOrderPaymentSummary } from "@/lib/types";
import { formatRupiah, formatTanggalWaktu } from "@/lib/utils";

interface PaymentInstructionClientProps {
  order: PublicOrderPaymentSummary;
}

export function PaymentInstructionClient({
  order,
}: PaymentInstructionClientProps) {
  const router = useRouter();
  const [isChecking, setIsChecking] = React.useState(false);

  const isPaid =
    order.status === "dibayar" ||
    order.status === "dikirim" ||
    order.status === "selesai";

  const isCancelled = order.status === "dibatalkan";
  const paymentLabel = getPaymentMethodLabel(
    order.paymentMethod,
    order.paymentBank
  );
  const whatsappUrl = buildWhatsAppConfirmationUrl({
    orderCode: order.code,
    total: order.total,
    paymentMethod: order.paymentMethod,
    paymentBank: order.paymentBank,
  });

  async function handleCopy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} berhasil disalin.`);
    } catch {
      toast.error(`Gagal menyalin ${label}. Salin secara manual.`);
    }
  }

  function handleRefreshStatus() {
    setIsChecking(true);
    router.refresh();
    window.setTimeout(() => {
      setIsChecking(false);
    }, 450);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-secondary">
            Kode Pesanan:{" "}
            <span className="font-semibold text-ink-primary">{order.code}</span>
          </p>
          <h1 className="mt-1 text-[28px] font-bold text-ink-primary sm:text-[32px]">
            {isPaid
              ? "Pembayaran Diterima"
              : isCancelled
                ? "Pesanan Dibatalkan"
                : "Selesaikan pembayaran Anda"}
          </h1>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {isPaid ? (
            <Card className="border-brand-200 bg-brand-50/40">
              <CardContent className="flex flex-col items-center p-8 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-status-success">
                  <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-bold text-ink-primary">
                  Pembayaran diterima. Pesanan Anda sedang kami siapkan.
                </h2>
                <p className="mt-2 max-w-md text-sm text-ink-secondary">
                  Bukti pembayaran dikirim ke email yang Anda daftarkan saat
                  checkout. Anda dapat memantau status pengiriman kapan saja melalui
                  halaman Cek Pesanan.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button asChild>
                    <Link href="/pesanan">Cek Riwayat Pesanan</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/">Kembali ke Katalog</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : isCancelled ? (
            <Card>
              <CardContent className="p-8 text-center">
                <h2 className="text-xl font-bold text-ink-primary">
                  Pesanan ini telah dibatalkan
                </h2>
                <p className="mt-2 text-sm text-ink-secondary">
                  Jika Anda merasa ini adalah kekeliruan, silakan hubungi admin
                  melalui WhatsApp ({STORE_WHATSAPP.display}) atau buat pesanan baru.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Button asChild>
                    <Link href="/">Kembali ke Katalog</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  {order.paymentMethod === "qris" ? (
                    <>
                      <QrCode className="h-5 w-5 text-brand-600" aria-hidden="true" />
                      Pembayaran {QRIS_STATIC_INFO.label}
                    </>
                  ) : (
                    <>
                      <CreditCard
                        className="h-5 w-5 text-brand-600"
                        aria-hidden="true"
                      />
                      {paymentLabel}
                    </>
                  )}
                </CardTitle>
                <CardDescription>
                  {order.paymentMethod === "qris"
                    ? "Pindai kode QRIS di bawah ini menggunakan aplikasi mobile banking atau dompet digital Anda, lalu konfirmasi lewat WhatsApp."
                    : `Transfer sesuai total pembayaran ke rekening ${DIRECT_TRANSFER_BANK.bankName} di bawah ini, lalu kirim bukti transfer lewat WhatsApp.`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="rounded-[8px] border border-border-default bg-surface-page p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                    Total yang harus dibayar
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p className="text-2xl font-bold tabular-nums text-brand-700">
                      {formatRupiah(order.total)}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        handleCopy(String(order.total), "Total pembayaran")
                      }
                    >
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      Salin Nominal
                    </Button>
                  </div>
                </div>

                {order.paymentMethod === "qris" ? (
                  <div className="flex flex-col items-center rounded-[12px] border border-border-default bg-surface-card p-5 text-center">
                    <p className="mb-1 text-sm font-semibold text-ink-primary">
                      {QRIS_STATIC_INFO.merchantName}
                    </p>
                    <p className="mb-4 text-xs text-ink-secondary">
                      NMID: {QRIS_STATIC_INFO.nmid}
                    </p>
                    <div className="relative w-full max-w-[300px] overflow-hidden rounded-[8px] border border-border-default bg-white">
                      <Image
                        src={QRIS_STATIC_INFO.imagePath}
                        alt={`Kode QRIS ${QRIS_STATIC_INFO.merchantName}`}
                        width={680}
                        height={954}
                        className="h-auto w-full object-contain"
                        priority
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-[8px] border border-brand-200 bg-brand-50/50 p-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                        Bank Tujuan
                      </p>
                      <p className="mt-0.5 text-base font-bold text-ink-primary">
                        Bank {DIRECT_TRANSFER_BANK.bankName}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                        Nomor Rekening
                      </p>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                        <p className="font-mono text-2xl font-bold tracking-wider text-ink-primary">
                          {DIRECT_TRANSFER_BANK.accountNumber}
                        </p>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            handleCopy(
                              DIRECT_TRANSFER_BANK.accountNumber,
                              "Nomor Rekening BCA"
                            )
                          }
                        >
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          Salin No. Rekening
                        </Button>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                        Atas Nama
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-ink-primary">
                        {DIRECT_TRANSFER_BANK.accountHolder}
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-3 rounded-[8px] border border-brand-200 bg-brand-50/60 p-4">
                  <p className="text-sm font-semibold text-ink-primary">
                    Konfirmasi Pembayaran via WhatsApp
                  </p>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Setelah membayar, kirimkan bukti transfer atau tangkapan layar
                    QRIS ke WhatsApp admin di{" "}
                    <strong className="font-semibold text-ink-primary">
                      {STORE_WHATSAPP.display}
                    </strong>{" "}
                    agar pesanan Anda segera diverifikasi.
                  </p>
                  <Button asChild className="w-full" size="lg">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      Konfirmasi via WhatsApp ({STORE_WHATSAPP.display})
                    </a>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
                  <p className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                    <Clock className="h-4 w-4 text-status-warning" aria-hidden="true" />
                    Status diperbarui setelah admin memverifikasi pembayaran Anda.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isChecking}
                    onClick={handleRefreshStatus}
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    Periksa Status
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">Rincian Pesanan</CardTitle>
            <CardDescription>
              Dibuat pada {formatTanggalWaktu(order.createdAt)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-1 rounded-[8px] bg-surface-page p-3.5">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                Tujuan &amp; Pengiriman
              </p>
              <p className="font-semibold text-ink-primary">
                {order.destinationCityName}
              </p>
              <p className="text-xs text-ink-secondary">
                Kurir: {getCourierLabel(order.courier)} {order.courierService}
              </p>
            </div>

            <ul className="divide-y divide-border-default">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-2 py-2.5 first:pt-0"
                >
                  <div>
                    <p className="font-medium text-ink-primary">
                      {item.productName}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {item.variantLabel} | {item.quantity} x{" "}
                      {formatRupiah(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-ink-primary">
                    {formatRupiah(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-1.5 border-t border-border-default pt-3">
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
                  Ongkir ({getCourierLabel(order.courier)} {order.courierService})
                </span>
                <span className="tabular-nums text-ink-primary">
                  {formatRupiah(order.shippingCost)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border-default pt-2.5 text-base font-bold text-ink-primary">
                <span>Total</span>
                <span className="tabular-nums text-brand-700">
                  {formatRupiah(order.total)}
                </span>
              </div>
            </div>

            <div className="border-t border-border-default pt-3 text-xs text-ink-secondary">
              Untuk melihat detail alamat penerima, gunakan halaman{" "}
              <Link href="/pesanan" className="font-semibold text-brand-700 hover:underline">
                Cek Riwayat Pesanan
              </Link>{" "}
              dengan kode pesanan dan email Anda.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
