import type { Metadata } from "next";
import { OrderLookupClient } from "@/components/order-lookup-client";

export const metadata: Metadata = {
  title: "Cek Riwayat Pesanan | E-Storez71",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OrderLookupPage() {
  return <OrderLookupClient />;
}
