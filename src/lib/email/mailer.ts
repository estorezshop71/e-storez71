import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getGmailConfig, sendViaGmailApi } from "@/lib/email/gmail";
import { getResendConfig, sendViaResend } from "@/lib/email/resend";
import { getPaymentMethodLabel } from "@/lib/payment";
import { getCourierLabel } from "@/lib/types";
import { formatRupiah, formatTanggalWaktu } from "@/lib/utils";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface SendOrderPaidEmailResult {
  sent: boolean;
  provider?: "gmail" | "resend";
  reason?: string;
}

export async function sendOrderPaidConfirmationEmail(
  orderId: string
): Promise<SendOrderPaidEmailResult> {
  const gmailConfig = getGmailConfig();
  const resendConfig = getResendConfig();

  if (!gmailConfig && !resendConfig) {
    console.warn(
      `Email konfirmasi untuk pesanan ${orderId} dilewati: konfigurasi Gmail API (GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, EMAIL_FROM) atau Resend (RESEND_API_KEY, EMAIL_FROM) belum lengkap.`
    );
    return { sent: false, reason: "missing_config" };
  }

  try {
    const order = await db.query.orders.findFirst({
      where: eq(orders.id, orderId),
      with: { items: true },
    });

    if (!order) {
      return { sent: false, reason: "order_not_found" };
    }

    if (order.emailSentAt) {
      return { sent: false, reason: "already_sent" };
    }

    const paidTimeText = order.paidAt
      ? formatTanggalWaktu(order.paidAt.toISOString())
      : formatTanggalWaktu(new Date().toISOString());
    const paymentLabel = getPaymentMethodLabel(
      order.paymentMethod,
      order.paymentBank
    );
    const courierLabel = `${getCourierLabel(order.courier)} ${order.courierService}`;

    const itemsRowsHtml = order.items
      .map((item) => {
        const lineTotal = item.unitPrice * item.quantity;
        const variantPart = item.variantLabel
          ? ` (${escapeHtml(item.variantLabel)})`
          : "";
        return `
          <tr>
            <td style="padding:10px 8px;border-bottom:1px solid #E2E8F0;color:#0F172A;">
              <strong>${escapeHtml(item.productName)}</strong>${variantPart}<br />
              <span style="font-size:12px;color:#475569;">${item.quantity} x ${formatRupiah(item.unitPrice)}</span>
            </td>
            <td style="padding:10px 8px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:600;color:#0F172A;white-space:nowrap;">
              ${formatRupiah(lineTotal)}
            </td>
          </tr>
        `;
      })
      .join("");

    const discountRowHtml =
      order.discountAmount > 0
        ? `
          <tr>
            <td style="padding:6px 0;color:#047857;">Diskon (${escapeHtml(order.discountCode ?? "")})</td>
            <td style="padding:6px 0;text-align:right;color:#047857;">-${formatRupiah(order.discountAmount)}</td>
          </tr>
        `
        : "";

    const html = `
      <div style="font-family:Inter,system-ui,-apple-system,sans-serif;background:#F8FAFC;padding:24px;color:#0F172A;">
        <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;padding:24px;">
          <h1 style="margin:0 0 8px;font-size:20px;color:#047857;">Pembayaran Diterima - E-Storez71</h1>
          <p style="margin:0 0 16px;font-size:14px;color:#475569;">
            Halo ${escapeHtml(order.customerName)}, terima kasih telah berbelanja di E-Storez71.
            Pembayaran untuk pesanan <strong>${escapeHtml(order.code)}</strong> telah kami konfirmasi pada ${escapeHtml(paidTimeText)}.
          </p>

          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:14px;margin-bottom:18px;font-size:13px;">
            <p style="margin:0 0 4px;"><strong>Metode Pembayaran:</strong> ${escapeHtml(paymentLabel)}</p>
            <p style="margin:0 0 4px;"><strong>Pengiriman:</strong> ${escapeHtml(courierLabel)}</p>
            <p style="margin:0;"><strong>Alamat Tujuan:</strong> ${escapeHtml(order.shippingAddress)} (${escapeHtml(order.destinationCityName)})</p>
          </div>

          <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px;">
            <thead>
              <tr>
                <th style="text-align:left;padding:8px;border-bottom:2px solid #E2E8F0;color:#475569;font-size:12px;">Produk</th>
                <th style="text-align:right;padding:8px;border-bottom:2px solid #E2E8F0;color:#475569;font-size:12px;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRowsHtml}
            </tbody>
          </table>

          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr>
              <td style="padding:6px 0;color:#475569;">Subtotal Produk</td>
              <td style="padding:6px 0;text-align:right;color:#0F172A;">${formatRupiah(order.subtotal)}</td>
            </tr>
            ${discountRowHtml}
            <tr>
              <td style="padding:6px 0;color:#475569;">Ongkos Kirim (${escapeHtml(courierLabel)})</td>
              <td style="padding:6px 0;text-align:right;color:#0F172A;">${formatRupiah(order.shippingCost)}</td>
            </tr>
            <tr>
              <td style="padding:10px 0 0;border-top:1px solid #E2E8F0;font-size:16px;font-weight:700;color:#0F172A;">Total Dibayar</td>
              <td style="padding:10px 0 0;border-top:1px solid #E2E8F0;text-align:right;font-size:16px;font-weight:700;color:#047857;">${formatRupiah(order.total)}</td>
            </tr>
          </table>

          <p style="margin:20px 0 0;font-size:12px;color:#475569;">
            Anda dapat memantau status pesanan kapan saja melalui halaman Cek Pesanan dengan memasukkan kode pesanan dan email Anda.
          </p>
        </div>
      </div>
    `;

    const text = [
      "Pembayaran Diterima - E-Storez71",
      `Halo ${order.customerName},`,
      `Pembayaran untuk pesanan ${order.code} telah dikonfirmasi pada ${paidTimeText}.`,
      `Metode Pembayaran: ${paymentLabel}`,
      `Pengiriman: ${courierLabel}`,
      `Alamat Tujuan: ${order.shippingAddress} (${order.destinationCityName})`,
      "",
      "Rincian Barang:",
      ...order.items.map(
        (item) =>
          `- ${item.productName}${item.variantLabel ? ` (${item.variantLabel})` : ""} x${item.quantity}: ${formatRupiah(item.unitPrice * item.quantity)}`
      ),
      "",
      `Subtotal: ${formatRupiah(order.subtotal)}`,
      ...(order.discountAmount > 0
        ? [`Diskon (${order.discountCode ?? ""}): -${formatRupiah(order.discountAmount)}`]
        : []),
      `Ongkos Kirim: ${formatRupiah(order.shippingCost)}`,
      `Total Dibayar: ${formatRupiah(order.total)}`,
    ].join("\n");

    const subject = `Konfirmasi Pembayaran Pesanan ${order.code} - E-Storez71`;

    let provider: "gmail" | "resend" = "gmail";
    let sendResult: { ok: true } | { ok: false; reason: string };

    if (gmailConfig) {
      provider = "gmail";
      sendResult = await sendViaGmailApi({
        config: gmailConfig,
        to: order.customerEmail,
        subject,
        text,
        html,
      });
    } else {
      provider = "resend";
      sendResult = await sendViaResend({
        config: resendConfig!,
        to: order.customerEmail,
        subject,
        text,
        html,
      });
    }

    if (!sendResult.ok) {
      return { sent: false, provider, reason: sendResult.reason };
    }

    await db
      .update(orders)
      .set({ emailSentAt: new Date(), updatedAt: new Date() })
      .where(and(eq(orders.id, order.id), isNull(orders.emailSentAt)));

    return { sent: true, provider };
  } catch (error: unknown) {
    console.error("sendOrderPaidConfirmationEmail error:", error);
    return { sent: false, reason: "exception" };
  }
}
