import test from "node:test";
import assert from "node:assert/strict";
import { buildRawMimeEmail } from "../email/gmail";
import {
  buildPaymentInstructionText,
  buildWhatsAppConfirmationUrl,
  DIRECT_TRANSFER_BANK,
  getPaymentMethodLabel,
  QRIS_STATIC_INFO,
  STORE_WHATSAPP,
} from "../payment";
import { checkRateLimit } from "../rate-limit";
import {
  ALLOWED_ADMIN_STATUS_TRANSITIONS,
  formatVariantLabel,
  getProductPriceRange,
  getProductTotalStock,
  getVariantPrice,
} from "../types";
import { calculateDiscountAmount, formatRupiah, slugify } from "../utils";

test("calculateDiscountAmount menghitung potongan persen dan nominal dengan batas subtotal", () => {
  assert.equal(calculateDiscountAmount(85000, "persen", 10), 8500);
  assert.equal(calculateDiscountAmount(10001, "persen", 10), 1000);
  assert.equal(calculateDiscountAmount(85000, "nominal", 20000), 20000);
  assert.equal(calculateDiscountAmount(15000, "nominal", 20000), 15000);
  assert.equal(calculateDiscountAmount(0, "persen", 50), 0);
});

test("pembayaran BCA direct dan QRIS menghasilkan label, instruksi, dan URL WhatsApp yang benar", () => {
  assert.equal(DIRECT_TRANSFER_BANK.accountNumber, "1661869378");
  assert.equal(DIRECT_TRANSFER_BANK.accountHolder, "Hendro Wahyudi");
  assert.equal(STORE_WHATSAPP.display, "085693109917");

  assert.equal(getPaymentMethodLabel("qris"), "QRIS");
  assert.equal(getPaymentMethodLabel("transfer_bank", "bca"), "Transfer Bank BCA");
  assert.equal(
    buildPaymentInstructionText("transfer_bank"),
    "BCA 1661869378 a.n. Hendro Wahyudi"
  );
  assert.equal(
    buildPaymentInstructionText("qris"),
    `QRIS ${QRIS_STATIC_INFO.merchantName} (NMID: ${QRIS_STATIC_INFO.nmid})`
  );

  const waUrl = buildWhatsAppConfirmationUrl({
    orderCode: "ES71-261206-AB12",
    total: 98500,
    paymentMethod: "transfer_bank",
    paymentBank: "bca",
  });
  assert.ok(waUrl.startsWith("https://wa.me/6285693109917?text="));
  const decoded = decodeURIComponent(waUrl.split("?text=")[1] ?? "");
  assert.ok(decoded.includes("ES71-261206-AB12"));
  assert.ok(decoded.includes("Transfer Bank BCA"));
  assert.ok(decoded.includes(formatRupiah(98500)));
});

test("transisi status pesanan admin mengikuti aturan alur", () => {
  assert.deepEqual(ALLOWED_ADMIN_STATUS_TRANSITIONS.menunggu_pembayaran, [
    "dibayar",
    "dibatalkan",
  ]);
  assert.deepEqual(ALLOWED_ADMIN_STATUS_TRANSITIONS.dibayar, ["dikirim"]);
  assert.deepEqual(ALLOWED_ADMIN_STATUS_TRANSITIONS.dikirim, ["selesai"]);
  assert.deepEqual(ALLOWED_ADMIN_STATUS_TRANSITIONS.selesai, []);
  assert.deepEqual(ALLOWED_ADMIN_STATUS_TRANSITIONS.dibatalkan, []);
});

test("utilitas produk, label varian, dan slugify bekerja sesuai aturan", () => {
  assert.equal(
    formatVariantLabel({ size: "500ml", dimension: "Standar" }),
    "500ml / Standar"
  );
  assert.equal(formatVariantLabel({ size: "L", dimension: "" }), "L");
  assert.equal(
    getProductTotalStock({
      variants: [
        { id: "1", size: "M", dimension: "", price: null, weightGram: 200, stock: 5 },
        { id: "2", size: "L", dimension: "", price: null, weightGram: 220, stock: 7 },
      ],
    }),
    12
  );
  assert.equal(
    getVariantPrice(50000, { price: 75000 }),
    75000
  );
  assert.equal(
    getVariantPrice(50000, { price: null }),
    50000
  );
  assert.deepEqual(
    getProductPriceRange({
      price: 52500,
      variants: [
        { id: "1", size: "200 Gr", dimension: "", price: 52500, weightGram: 1000, stock: 10 },
        { id: "2", size: "600 Gr", dimension: "", price: 131600, weightGram: 1000, stock: 10 },
      ],
    }),
    { min: 52500, max: 131600 }
  );
  assert.equal(slugify("Tumbler Stainless 500ml!"), "tumbler-stainless-500ml");
});

test("checkRateLimit membatasi permintaan melebihi kuota jendela waktu", () => {
  const key = `test-key-${Date.now()}`;
  const first = checkRateLimit(key, 2, 60_000);
  const second = checkRateLimit(key, 2, 60_000);
  const third = checkRateLimit(key, 2, 60_000);

  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);
  assert.equal(third.allowed, false);
  assert.equal(third.remaining, 0);
});

test("buildRawMimeEmail menyusun MIME base64url dengan header dan isi HTML/text", () => {
  const raw = buildRawMimeEmail({
    from: "toko@gmail.com",
    to: "pembeli@example.com",
    subject: "Konfirmasi Pesanan ES71-261207-AB12",
    text: "Halo pembeli",
    html: "<p>Halo pembeli</p>",
  });
  const decoded = Buffer.from(raw, "base64url").toString("utf8");
  assert.ok(decoded.includes("From: toko@gmail.com"));
  assert.ok(decoded.includes("To: pembeli@example.com"));
  assert.ok(decoded.includes("Subject: Konfirmasi Pesanan ES71-261207-AB12"));
  assert.ok(decoded.includes('Content-Type: text/html; charset="UTF-8"'));
});
