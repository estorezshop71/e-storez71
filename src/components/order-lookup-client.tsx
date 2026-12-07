"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { getPaymentMethodLabel } from "@/lib/payment";
import { getCourierLabel, type Order } from "@/lib/types";
import { formatRupiah, formatTanggalWaktu } from "@/lib/utils";

export function OrderLookupClient() {
  const [orderCode, setOrderCode] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [result, setResult] = React.useState<Order | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string>("");

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    const trimmedCode = orderCode.trim();
    const trimmedEmail = email.trim();

    if (!trimmedCode || !trimmedEmail) {
      setResult(null);
      setErrorMessage("Nomor pesanan dan email wajib diisi.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode: trimmedCode,
          email: trimmedEmail,
        }),
        cache: "no-store",
      });

      const data = (await response.json()) as {
        order?: Order;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setResult(null);
        setErrorMessage(
          data.error ??
            "Pesanan tidak ditemukan. Periksa kembali nomor pesanan dan email Anda."
        );
        return;
      }

      setResult(data.order);
    } catch {
      setResult(null);
      setErrorMessage("Gagal mencari pesanan. Coba lagi beberapa saat.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6">
        <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
          Cek Riwayat Pesanan
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Masukkan nomor pesanan dan alamat email yang Anda gunakan saat checkout.
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Cari Pesanan Anda</CardTitle>
          <CardDescription>
            Nomor pesanan menggunakan format ES71-YYMMDD-XXXX yang dikirim saat checkout.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lookup-code">Nomor Pesanan</Label>
                <Input
                  id="lookup-code"
                  name="orderCode"
                  placeholder="Contoh: ES71-261205-AB12"
                  value={orderCode}
                  onChange={(event) =>
                    setOrderCode(event.target.value.toUpperCase())
                  }
                  aria-describedby={errorMessage ? "lookup-error" : undefined}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lookup-email">Email Pembeli</Label>
                <Input
                  id="lookup-email"
                  name="email"
                  type="email"
                  placeholder="dewi.lestari@contoh.id"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-describedby={errorMessage ? "lookup-error" : undefined}
                />
              </div>
            </div>

            {errorMessage && (
              <div
                id="lookup-error"
                role="alert"
                className="flex items-start gap-2 rounded-[8px] border border-red-200 bg-status-error-bg p-3.5 text-sm text-status-error"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Mencari Pesanan...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Periksa Pesanan
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader className="border-b border-border-default">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-ink-secondary">
                  Nomor Pesanan
                </p>
                <CardTitle className="mt-0.5">{result.code}</CardTitle>
                <CardDescription className="mt-1">
                  Dipesan pada {formatTanggalWaktu(result.createdAt)}
                </CardDescription>
              </div>
              <OrderStatusBadge status={result.status} />
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            <div className="grid grid-cols-1 gap-4 rounded-[8px] border border-border-default bg-surface-page p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Penerima &amp; Alamat
                </p>
                <p className="mt-1 font-semibold text-ink-primary">
                  {result.customerName}
                </p>
                <p className="text-ink-secondary">{result.customerPhone}</p>
                <p className="mt-1 text-ink-secondary">
                  {result.shippingAddress}
                </p>
                <p className="text-ink-secondary">{result.destinationCityName}</p>
              </div>
              <div className="space-y-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                    Metode Pembayaran
                  </p>
                  <p className="mt-1 font-medium text-ink-primary">
                    {getPaymentMethodLabel(
                      result.paymentMethod,
                      result.paymentBank
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                    Pengiriman
                  </p>
                  <p className="mt-1 font-medium text-ink-primary">
                    {getCourierLabel(result.courier)} {result.courierService}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="mb-3 text-sm font-semibold text-ink-primary">
                Rincian Barang
              </h2>
              <ul className="divide-y divide-border-default rounded-[8px] border border-border-default">
                {result.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-ink-primary">
                        {item.productName}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Varian: {item.variantLabel} | {item.quantity} x{" "}
                        {formatRupiah(item.unitPrice)}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-ink-primary">
                      {formatRupiah(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 border-t border-border-default pt-4 text-sm">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span className="tabular-nums text-ink-primary">
                  {formatRupiah(result.subtotal)}
                </span>
              </div>
              {result.discountAmount > 0 && (
                <div className="flex justify-between text-status-success">
                  <span>Diskon ({result.discountCode})</span>
                  <span className="tabular-nums">
                    -{formatRupiah(result.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-ink-secondary">
                <span>Ongkos kirim</span>
                <span className="tabular-nums text-ink-primary">
                  {formatRupiah(result.shippingCost)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border-default pt-3 text-base font-bold text-ink-primary">
                <span>Total Pembayaran</span>
                <span className="tabular-nums text-brand-700">
                  {formatRupiah(result.total)}
                </span>
              </div>
            </div>

            {result.status === "menunggu_pembayaran" && (
              <div className="flex justify-end border-t border-border-default pt-4">
                <Button asChild>
                  <Link href={`/pembayaran/${result.code}`}>
                    Lihat Instruksi Pembayaran
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
