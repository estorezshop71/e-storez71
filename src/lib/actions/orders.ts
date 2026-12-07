"use server";

import crypto from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { discountCodes, orderItems, orders, products, productVariants } from "@/db/schema";
import { assertAdminAction } from "@/lib/admin-guard";
import { sendOrderPaidConfirmationEmail } from "@/lib/email/mailer";
import { buildPaymentInstructionText, DIRECT_TRANSFER_BANK } from "@/lib/payment";
import { calculateDomesticShippingCost, getAllowedCouriers } from "@/lib/rajaongkir";
import {
  ALLOWED_ADMIN_STATUS_TRANSITIONS,
  formatVariantLabel,
  type OrderStatus,
} from "@/lib/types";
import { calculateDiscountAmount } from "@/lib/utils";

const createOrderInputSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(2, "Nama lengkap wajib diisi minimal 2 karakter.")
      .max(120),
    customerEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("Masukkan alamat email yang valid."),
    customerPhone: z
      .string()
      .trim()
      .refine(
        (val) => /^[0-9+]{10,15}$/.test(val.replace(/[\s-]/g, "")),
        "Nomor WhatsApp wajib 10 sampai 15 angka."
      ),
    shippingAddress: z
      .string()
      .trim()
      .min(10, "Alamat pengiriman minimal 10 karakter.")
      .max(500),
    destinationCityId: z.string().trim().min(1, "Kota tujuan wajib dipilih."),
    destinationCityName: z.string().trim().min(2, "Kota tujuan wajib dipilih."),
    courier: z.string().trim().toLowerCase().min(2),
    courierService: z.string().trim().min(1, "Layanan kurir wajib dipilih."),
    discountCode: z.string().trim().toUpperCase().optional().nullable(),
    paymentMethod: z.enum(["qris", "transfer_bank"]),
    paymentBank: z.enum(["bca"]).optional().nullable(),
    items: z
      .array(
        z.object({
          slug: z.string().trim().min(1),
          variant_id: z.string().uuid("Varian produk tidak valid."),
          quantity: z.coerce.number().int().min(1),
        })
      )
      .min(1, "Keranjang Anda masih kosong."),
  });

function generateOrderCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `ES71-${yy}${mm}${dd}-${suffix}`;
}

export interface CreateOrderActionResult {
  ok: boolean;
  error?: string;
  orderCode?: string;
}

export async function createOrderAction(
  rawInput: z.input<typeof createOrderInputSchema>
): Promise<CreateOrderActionResult> {
  const parsed = createOrderInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid.",
    };
  }

  const input = parsed.data;
  const allowedCouriers = getAllowedCouriers();
  if (!allowedCouriers.includes(input.courier)) {
    return { ok: false, error: "Kurir yang dipilih tidak tersedia." };
  }

  try {
    // Gabungkan item dengan varian yang sama agar validasi stok akurat.
    const mergedByVariant = new Map<string, { slug: string; quantity: number }>();
    for (const item of input.items) {
      const existing = mergedByVariant.get(item.variant_id);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        mergedByVariant.set(item.variant_id, {
          slug: item.slug,
          quantity: item.quantity,
        });
      }
    }

    const variantIds = Array.from(mergedByVariant.keys());
    const dbVariants = await db
      .select({
        variantId: productVariants.id,
        size: productVariants.size,
        dimension: productVariants.dimension,
        variantPrice: productVariants.price,
        weightGram: productVariants.weightGram,
        stock: productVariants.stock,
        productId: products.id,
        productName: products.name,
        productSlug: products.slug,
        productPrice: products.price,
        productIsActive: products.isActive,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(inArray(productVariants.id, variantIds));

    const variantMap = new Map(dbVariants.map((row) => [row.variantId, row]));

    let subtotal = 0;
    let totalWeightGram = 0;
    const preparedItems: {
      productId: string;
      variantId: string;
      productName: string;
      variantLabel: string;
      unitPrice: number;
      weightGram: number;
      quantity: number;
    }[] = [];

    for (const [variantId, reqItem] of mergedByVariant.entries()) {
      const row = variantMap.get(variantId);
      if (!row || !row.productIsActive || row.productSlug !== reqItem.slug) {
        return {
          ok: false,
          error:
            "Beberapa produk tidak lagi tersedia. Muat ulang keranjang Anda.",
        };
      }

      if (row.stock < reqItem.quantity) {
        return {
          ok: false,
          error: `Stok ${row.productName} hanya tersisa ${row.stock}`,
        };
      }

      const unitPrice = row.variantPrice ?? row.productPrice;
      subtotal += unitPrice * reqItem.quantity;
      totalWeightGram += row.weightGram * reqItem.quantity;
      preparedItems.push({
        productId: row.productId,
        variantId: row.variantId,
        productName: row.productName,
        variantLabel: formatVariantLabel({
          size: row.size,
          dimension: row.dimension,
        }),
        unitPrice,
        weightGram: row.weightGram,
        quantity: reqItem.quantity,
      });
    }

    // Hitung ulang ongkos kirim langsung di server dari RajaOngkir.
    const shippingResult = await calculateDomesticShippingCost({
      destinationCityId: input.destinationCityId,
      weightGram: totalWeightGram,
      courier: input.courier,
    });

    if (!shippingResult.ok) {
      return {
        ok: false,
        error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
      };
    }

    const matchedService = shippingResult.services.find(
      (svc) => svc.service.toLowerCase() === input.courierService.toLowerCase()
    );

    if (!matchedService) {
      return {
        ok: false,
        error:
          "Layanan kurir yang dipilih tidak tersedia lagi. Pilih ulang layanan pengiriman.",
      };
    }

    const shippingCost = matchedService.cost;

    // Hitung ulang potongan kode diskon di server.
    let appliedDiscountCode: string | null = null;
    let discountAmount = 0;

    if (input.discountCode) {
      const [foundDiscount] = await db
        .select()
        .from(discountCodes)
        .where(eq(discountCodes.code, input.discountCode))
        .limit(1);

      if (
        !foundDiscount ||
        !foundDiscount.isActive ||
        foundDiscount.expiresAt.getTime() < Date.now()
      ) {
        return { ok: false, error: "Kode diskon sudah tidak berlaku" };
      }

      appliedDiscountCode = foundDiscount.code;
      discountAmount = calculateDiscountAmount(
        subtotal,
        foundDiscount.type,
        foundDiscount.value
      );
    }

    const total = Math.max(0, subtotal - discountAmount + shippingCost);
    const paymentBank =
      input.paymentMethod === "transfer_bank" ? DIRECT_TRANSFER_BANK.code : null;
    const paymentInstruction = buildPaymentInstructionText(input.paymentMethod);

    // Stok belum dikurangi saat pesanan dibuat (dikurangi saat admin mengonfirmasi status Dibayar).
    let createdCode = "";
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const candidateCode = generateOrderCode();
      try {
        await db.transaction(async (tx) => {
          const [createdOrder] = await tx
            .insert(orders)
            .values({
              code: candidateCode,
              customerName: input.customerName,
              customerEmail: input.customerEmail,
              customerPhone: input.customerPhone,
              shippingAddress: input.shippingAddress,
              destinationCityId: input.destinationCityId,
              destinationCityName: input.destinationCityName,
              courier: input.courier,
              courierService: matchedService.service,
              totalWeightGram,
              subtotal,
              discountCode: appliedDiscountCode,
              discountAmount,
              shippingCost,
              total,
              status: "menunggu_pembayaran",
              paymentMethod: input.paymentMethod,
              paymentBank,
              paymentGatewayRef: null,
              paymentInstruction,
            })
            .returning({ id: orders.id });

          await tx.insert(orderItems).values(
            preparedItems.map((item) => ({
              orderId: createdOrder.id,
              productId: item.productId,
              variantId: item.variantId,
              productName: item.productName,
              variantLabel: item.variantLabel,
              unitPrice: item.unitPrice,
              weightGram: item.weightGram,
              quantity: item.quantity,
            }))
          );
        });
        createdCode = candidateCode;
        break;
      } catch (err: unknown) {
        const pgCode =
          typeof err === "object" && err !== null && "code" in err
            ? (err as { code?: string }).code
            : undefined;
        if (pgCode === "23505" && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    revalidatePath("/admin");
    revalidatePath("/admin/pesanan");

    return { ok: true, orderCode: createdCode };
  } catch (error: unknown) {
    console.error("createOrderAction error:", error);
    return {
      ok: false,
      error: "Pesanan belum bisa dibuat. Coba lagi beberapa saat.",
    };
  }
}

const updateOrderStatusSchema = z.object({
  orderId: z.string().uuid("ID pesanan tidak valid."),
  nextStatus: z.enum(["dibayar", "dikirim", "selesai", "dibatalkan"]),
});

export interface UpdateOrderStatusResult {
  ok: boolean;
  error?: string;
  status?: OrderStatus;
  emailSent?: boolean;
}

export async function updateOrderStatusAction(
  orderId: string,
  nextStatus: OrderStatus
): Promise<UpdateOrderStatusResult> {
  try {
    await assertAdminAction();

    const parsed = updateOrderStatusSchema.safeParse({ orderId, nextStatus });
    if (!parsed.success) {
      return {
        ok: false,
        error: "Perubahan status pesanan tidak diizinkan.",
      };
    }

    const [existing] = await db
      .select({ id: orders.id, code: orders.code, status: orders.status })
      .from(orders)
      .where(eq(orders.id, parsed.data.orderId))
      .limit(1);

    if (!existing) {
      return { ok: false, error: "Pesanan tidak ditemukan." };
    }

    const allowed = ALLOWED_ADMIN_STATUS_TRANSITIONS[existing.status];
    if (!allowed.includes(parsed.data.nextStatus)) {
      return {
        ok: false,
        error: "Perubahan status tersebut tidak diizinkan untuk status pesanan saat ini.",
      };
    }

    if (parsed.data.nextStatus === "dibayar") {
      const affectedProductIds = new Set<string>();

      const transitioned = await db.transaction(async (tx) => {
        const [updatedOrder] = await tx
          .update(orders)
          .set({
            status: "dibayar",
            paidAt: new Date(),
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(orders.id, existing.id),
              eq(orders.status, "menunggu_pembayaran")
            )
          )
          .returning({ id: orders.id });

        if (!updatedOrder) {
          return false;
        }

        const items = await tx
          .select({
            productId: orderItems.productId,
            variantId: orderItems.variantId,
            productName: orderItems.productName,
            quantity: orderItems.quantity,
          })
          .from(orderItems)
          .where(eq(orderItems.orderId, existing.id));

        for (const item of items) {
          if (item.productId) {
            affectedProductIds.add(item.productId);
          }
          if (!item.variantId) {
            continue;
          }

          const [variant] = await tx
            .select({ id: productVariants.id, stock: productVariants.stock })
            .from(productVariants)
            .where(eq(productVariants.id, item.variantId))
            .limit(1);

          if (!variant) {
            console.warn(
              `Varian ${item.variantId} untuk pesanan ${existing.code} sudah dihapus saat pengurangan stok.`
            );
            continue;
          }

          if (variant.stock < item.quantity) {
            console.warn(
              `Stok varian ${variant.id} (${item.productName}) kurang untuk pesanan ${existing.code}: tersedia ${variant.stock}, dipesan ${item.quantity}.`
            );
          }

          const nextVariantStock = Math.max(0, variant.stock - item.quantity);
          await tx
            .update(productVariants)
            .set({ stock: nextVariantStock, updatedAt: new Date() })
            .where(eq(productVariants.id, variant.id));
        }

        if (affectedProductIds.size > 0) {
          const productIds = Array.from(affectedProductIds);
          const stockTotals = await tx
            .select({
              productId: productVariants.productId,
              totalStock: sql<number>`coalesce(sum(${productVariants.stock}), 0)::int`,
            })
            .from(productVariants)
            .where(inArray(productVariants.productId, productIds))
            .groupBy(productVariants.productId);

          const totalMap = new Map(
            stockTotals.map((row) => [row.productId, row.totalStock])
          );

          for (const productId of productIds) {
            await tx
              .update(products)
              .set({
                stock: totalMap.get(productId) ?? 0,
                updatedAt: new Date(),
              })
              .where(eq(products.id, productId));
          }
        }

        return true;
      });

      if (!transitioned) {
        return {
          ok: false,
          error: "Pesanan sudah dikonfirmasi sebelumnya.",
        };
      }

      if (affectedProductIds.size > 0) {
        const slugRows = await db
          .select({ slug: products.slug })
          .from(products)
          .where(inArray(products.id, Array.from(affectedProductIds)));

        revalidateTag("products");
        revalidatePath("/");
        revalidatePath("/admin/produk");
        for (const row of slugRows) {
          revalidatePath(`/produk/${row.slug}`);
        }
      }

      const emailResult = await sendOrderPaidConfirmationEmail(existing.id);

      revalidatePath("/admin");
      revalidatePath("/admin/pesanan");
      revalidatePath(`/admin/pesanan/${existing.id}`);
      revalidatePath(`/pembayaran/${existing.code}`);

      return {
        ok: true,
        status: "dibayar",
        emailSent: emailResult.sent,
      };
    }

    await db
      .update(orders)
      .set({
        status: parsed.data.nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, existing.id));

    revalidatePath("/admin");
    revalidatePath("/admin/pesanan");
    revalidatePath(`/admin/pesanan/${existing.id}`);
    revalidatePath(`/pembayaran/${existing.code}`);

    return { ok: true, status: parsed.data.nextStatus };
  } catch (error: unknown) {
    console.error("updateOrderStatusAction error:", error);
    return {
      ok: false,
      error: "Gagal memperbarui status pesanan.",
    };
  }
}

export async function resendOrderPaidEmailAction(
  orderId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await assertAdminAction();

    if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
      return { ok: false, error: "ID pesanan tidak valid." };
    }

    const [existing] = await db
      .select({
        id: orders.id,
        status: orders.status,
        emailSentAt: orders.emailSentAt,
      })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existing) {
      return { ok: false, error: "Pesanan tidak ditemukan." };
    }

    if (
      existing.status === "menunggu_pembayaran" ||
      existing.status === "dibatalkan"
    ) {
      return {
        ok: false,
        error: "Email konfirmasi hanya dapat dikirim untuk pesanan yang sudah dibayar.",
      };
    }

    if (existing.emailSentAt) {
      return { ok: false, error: "Email konfirmasi sudah pernah dikirim." };
    }

    const result = await sendOrderPaidConfirmationEmail(existing.id);
    if (!result.sent) {
      return {
        ok: false,
        error:
          result.reason === "missing_config"
            ? "Konfigurasi Gmail API atau Resend di .env belum lengkap."
            : "Gagal mengirim email konfirmasi. Periksa log server.",
      };
    }

    revalidatePath(`/admin/pesanan/${existing.id}`);
    return { ok: true };
  } catch (error: unknown) {
    console.error("resendOrderPaidEmailAction error:", error);
    return { ok: false, error: "Gagal mengirim email konfirmasi." };
  }
}
