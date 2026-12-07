import type { PaymentMethod } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";

export const DIRECT_TRANSFER_BANK = {
  code: "bca",
  bankName: "BCA",
  accountNumber: "1661869378",
  accountHolder: "Hendro Wahyudi",
  label: "Transfer Bank BCA",
} as const;

export const QRIS_STATIC_INFO = {
  merchantName: "HENDRO WAHYUDI, KESEHATAN & OLAHRAGA",
  nmid: "ID1025464276167",
  imagePath: "/images/qris-estorez71.jpg",
  label: "QRIS",
} as const;

export const STORE_WHATSAPP = {
  display: "085693109917",
  international: "6285693109917",
} as const;

export function getPaymentMethodLabel(
  paymentMethod: PaymentMethod,
  paymentBank?: string | null
): string {
  if (paymentMethod === "qris") {
    return "QRIS";
  }
  if (paymentMethod === "transfer_bank") {
    return DIRECT_TRANSFER_BANK.label;
  }
  const bankUpper = paymentBank ? paymentBank.toUpperCase() : "";
  return bankUpper ? `Virtual Account ${bankUpper}` : "Virtual Account";
}

export function buildPaymentInstructionText(paymentMethod: PaymentMethod): string {
  if (paymentMethod === "qris") {
    return `QRIS ${QRIS_STATIC_INFO.merchantName} (NMID: ${QRIS_STATIC_INFO.nmid})`;
  }
  if (paymentMethod === "transfer_bank") {
    return `${DIRECT_TRANSFER_BANK.bankName} ${DIRECT_TRANSFER_BANK.accountNumber} a.n. ${DIRECT_TRANSFER_BANK.accountHolder}`;
  }
  return "";
}

export function buildWhatsAppConfirmationUrl(params: {
  orderCode: string;
  total: number;
  paymentMethod: PaymentMethod;
  paymentBank?: string | null;
}): string {
  const methodLabel = getPaymentMethodLabel(
    params.paymentMethod,
    params.paymentBank
  );
  const message = [
    "Halo Admin E-Storez71, saya ingin konfirmasi pembayaran pesanan:",
    `Kode Pesanan: ${params.orderCode}`,
    `Metode Pembayaran: ${methodLabel}`,
    `Total Bayar: ${formatRupiah(params.total)}`,
    "",
    "Berikut saya lampirkan bukti pembayarannya. Terima kasih.",
  ].join("\n");

  return `https://wa.me/${STORE_WHATSAPP.international}?text=${encodeURIComponent(
    message
  )}`;
}
