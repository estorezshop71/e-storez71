"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { discountCodes } from "@/db/schema";
import { assertAdminAction } from "@/lib/admin-guard";
import { calculateDiscountAmount } from "@/lib/utils";
import type { DiscountCode } from "@/lib/types";

const discountInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z0-9]{3,20}$/,
        "Kode harus 3 sampai 20 karakter berupa huruf kapital dan angka."
      ),
    type: z.enum(["persen", "nominal"]),
    value: z.coerce.number().int("Nilai potongan harus berupa bilangan bulat."),
    expiresAt: z.string().min(1, "Tanggal kedaluwarsa wajib diisi."),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "persen" && (data.value < 1 || data.value > 100)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Nilai diskon persen harus antara 1 sampai 100.",
      });
    }
    if (data.type === "nominal" && data.value < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Nilai diskon nominal minimal Rp1.",
      });
    }
    const parsedDate = new Date(data.expiresAt);
    if (Number.isNaN(parsedDate.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expiresAt"],
        message: "Tanggal kedaluwarsa tidak valid.",
      });
    }
  });

export interface DiscountActionResult {
  ok: boolean;
  error?: string;
  discount?: DiscountCode;
}

function toEndOfDayWib(dateString: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return new Date(`${dateString}T23:59:59+07:00`);
  }
  return new Date(dateString);
}

export async function createDiscountAction(
  input: z.input<typeof discountInputSchema>
): Promise<DiscountActionResult> {
  try {
    await assertAdminAction();

    const parsed = discountInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data kode diskon tidak valid.",
      };
    }

    const [duplicate] = await db
      .select({ id: discountCodes.id })
      .from(discountCodes)
      .where(eq(discountCodes.code, parsed.data.code))
      .limit(1);

    if (duplicate) {
      return { ok: false, error: "Kode diskon sudah digunakan" };
    }

    const [inserted] = await db
      .insert(discountCodes)
      .values({
        code: parsed.data.code,
        type: parsed.data.type,
        value: parsed.data.value,
        expiresAt: toEndOfDayWib(parsed.data.expiresAt),
        isActive: parsed.data.isActive,
      })
      .returning();

    revalidatePath("/admin/diskon");

    return {
      ok: true,
      discount: {
        id: inserted.id,
        code: inserted.code,
        type: inserted.type,
        value: inserted.value,
        expiresAt: inserted.expiresAt.toISOString(),
        isActive: inserted.isActive,
        createdAt: inserted.createdAt.toISOString(),
      },
    };
  } catch (error: unknown) {
    console.error("createDiscountAction error:", error);
    return {
      ok: false,
      error: "Gagal menambahkan kode diskon.",
    };
  }
}

export async function updateDiscountAction(
  id: string,
  input: z.input<typeof discountInputSchema>
): Promise<DiscountActionResult> {
  try {
    await assertAdminAction();

    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      return { ok: false, error: "ID kode diskon tidak valid." };
    }

    const parsed = discountInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data kode diskon tidak valid.",
      };
    }

    const [duplicate] = await db
      .select({ id: discountCodes.id })
      .from(discountCodes)
      .where(
        and(eq(discountCodes.code, parsed.data.code), ne(discountCodes.id, id))
      )
      .limit(1);

    if (duplicate) {
      return { ok: false, error: "Kode diskon sudah digunakan" };
    }

    const [updated] = await db
      .update(discountCodes)
      .set({
        code: parsed.data.code,
        type: parsed.data.type,
        value: parsed.data.value,
        expiresAt: toEndOfDayWib(parsed.data.expiresAt),
        isActive: parsed.data.isActive,
      })
      .where(eq(discountCodes.id, id))
      .returning();

    if (!updated) {
      return { ok: false, error: "Kode diskon tidak ditemukan." };
    }

    revalidatePath("/admin/diskon");

    return {
      ok: true,
      discount: {
        id: updated.id,
        code: updated.code,
        type: updated.type,
        value: updated.value,
        expiresAt: updated.expiresAt.toISOString(),
        isActive: updated.isActive,
        createdAt: updated.createdAt.toISOString(),
      },
    };
  } catch (error: unknown) {
    console.error("updateDiscountAction error:", error);
    return {
      ok: false,
      error: "Gagal memperbarui kode diskon.",
    };
  }
}

export interface ValidateDiscountResult {
  ok: boolean;
  error?: string;
  discount?: {
    code: string;
    type: "persen" | "nominal";
    value: number;
    amount: number;
  };
}

export async function validateDiscountCodeAction(
  rawCode: string,
  subtotal: number
): Promise<ValidateDiscountResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, error: "Masukkan kode diskon terlebih dahulu." };
  }

  const safeSubtotal = Math.max(0, Math.trunc(subtotal));

  try {
    const [found] = await db
      .select()
      .from(discountCodes)
      .where(eq(discountCodes.code, code))
      .limit(1);

    if (!found) {
      return { ok: false, error: "Kode diskon tidak ditemukan." };
    }

    if (!found.isActive || found.expiresAt.getTime() < Date.now()) {
      return { ok: false, error: "Kode diskon sudah tidak berlaku" };
    }

    const amount = calculateDiscountAmount(safeSubtotal, found.type, found.value);

    return {
      ok: true,
      discount: {
        code: found.code,
        type: found.type,
        value: found.value,
        amount,
      },
    };
  } catch (error: unknown) {
    console.error("validateDiscountCodeAction error:", error);
    return { ok: false, error: "Gagal memeriksa kode diskon. Coba lagi." };
  }
}
