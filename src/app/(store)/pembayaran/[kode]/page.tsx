import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PaymentInstructionClient } from "@/components/payment-instruction-client";
import { getPublicOrderPaymentByCode } from "@/lib/queries/orders";

export const metadata: Metadata = {
  title: "Instruksi Pembayaran | E-Storez71",
  robots: {
    index: false,
    follow: false,
  },
};

interface PaymentPageProps {
  params: Promise<{ kode: string }>;
}

export default async function PaymentInstructionPage({
  params,
}: PaymentPageProps) {
  const { kode } = await params;
  const order = await getPublicOrderPaymentByCode(kode);

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Card className="p-10 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-status-error-bg text-status-error">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-ink-primary">
            Pesanan tidak ditemukan
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Kode pesanan {kode} tidak terdaftar di sistem kami.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/pesanan">Cek Riwayat Pesanan</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Kembali ke Katalog</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return <PaymentInstructionClient order={order} />;
}
