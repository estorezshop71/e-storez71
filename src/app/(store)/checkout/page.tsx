import type { Metadata } from "next";
import { CheckoutClient } from "@/components/checkout-client";
import { getAllowedCouriers } from "@/lib/rajaongkir";

export const metadata: Metadata = {
  title: "Checkout | E-Storez71",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutPage() {
  const allowedCouriers = getAllowedCouriers();
  return <CheckoutClient allowedCouriers={allowedCouriers} />;
}
