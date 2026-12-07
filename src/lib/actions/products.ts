"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { and, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { categories, products, productVariants } from "@/db/schema";
import { assertAdminAction } from "@/lib/admin-guard";
import { uploadProductImageToBunny } from "@/lib/bunny";

const variantInputSchema = z.object({
  id: z.string().optional(),
  size: z.string().trim().max(50),
  dimension: z.string().trim().max(50),
  price: z
    .union([z.coerce.number().int("Harga varian harus bilangan bulat minimal Rp1.").min(1, "Harga varian minimal Rp1."), z.null()])
    .optional(),
  weightGram: z.coerce
    .number()
    .int("Berat minimal 1 gram")
    .min(1, "Berat minimal 1 gram"),
  stock: z.coerce
    .number()
    .int("Stok minimal 0")
    .min(0, "Stok minimal 0"),
});

const productPayloadSchema = z.object({
  name: z.string().trim().min(2, "Nama produk wajib diisi minimal 2 karakter.").max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung."
    ),
  categoryName: z
    .string()
    .trim()
    .min(1, "Kategori wajib dipilih")
    .refine(
      (val) => val.length >= 2 && val.length <= 50,
      "Nama kategori harus 2 sampai 50 karakter."
    ),
  description: z.string().trim().max(4000).default(""),
  price: z.coerce
    .number()
    .int("Harga harus berupa bilangan bulat minimal Rp1.")
    .min(1, "Harga harus berupa bilangan bulat minimal Rp1."),
  isActive: z.boolean(),
  removeImage: z.boolean().optional().default(false),
  variants: z
    .array(variantInputSchema)
    .min(1, "Produk wajib memiliki minimal 1 varian."),
});

export interface ProductActionResult {
  ok: boolean;
  error?: string;
  productId?: string;
}

function validateVariantList(
  variants: z.infer<typeof variantInputSchema>[]
): string | null {
  const seen = new Set<string>();
  for (const variant of variants) {
    if (!variant.size && !variant.dimension) {
      return "Isi minimal salah satu antara ukuran atau size pada setiap varian.";
    }
    const key = `${variant.size.toLowerCase()}::${variant.dimension.toLowerCase()}`;
    if (seen.has(key)) {
      return "Varian ini sudah ada";
    }
    seen.add(key);
  }
  return null;
}

function parseFormPayload(formData: FormData): {
  ok: true;
  data: z.infer<typeof productPayloadSchema>;
  imageFile: File | null;
} | { ok: false; error: string } {
  const rawVariants = formData.get("variants");
  let parsedVariants: unknown = [];
  if (typeof rawVariants === "string") {
    try {
      parsedVariants = JSON.parse(rawVariants);
    } catch {
      return { ok: false, error: "Format data varian tidak valid." };
    }
  }

  const parsed = productPayloadSchema.safeParse({
    name: formData.get("name") ?? "",
    slug: formData.get("slug") ?? "",
    categoryName: formData.get("categoryName") ?? "",
    description: formData.get("description") ?? "",
    price: formData.get("price"),
    isActive: formData.get("isActive") === "true",
    removeImage: formData.get("removeImage") === "true",
    variants: parsedVariants,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message ?? "Data produk tidak valid." };
  }

  const variantError = validateVariantList(parsed.data.variants);
  if (variantError) {
    return { ok: false, error: variantError };
  }

  const rawFile = formData.get("image");
  const imageFile =
    rawFile instanceof File && rawFile.size > 0 ? rawFile : null;

  return { ok: true, data: parsed.data, imageFile };
}

async function resolveOrCreateCategory(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  categoryName: string
): Promise<string> {
  const lower = categoryName.trim().toLowerCase();
  const [existing] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.nameLower, lower))
    .limit(1);

  if (existing) {
    return existing.id;
  }

  const [created] = await tx
    .insert(categories)
    .values({
      name: categoryName.trim(),
      nameLower: lower,
    })
    .returning({ id: categories.id });

  return created.id;
}

export async function createProductAction(
  formData: FormData
): Promise<ProductActionResult> {
  try {
    await assertAdminAction();

    const parsed = parseFormPayload(formData);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    const { data, imageFile } = parsed;

    const [duplicateSlug] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, data.slug))
      .limit(1);

    if (duplicateSlug) {
      return { ok: false, error: "Slug produk sudah digunakan." };
    }

    let uploadedImageUrl: string | null = null;
    if (imageFile) {
      const upload = await uploadProductImageToBunny(imageFile);
      if (!upload.ok) {
        return { ok: false, error: upload.error };
      }
      uploadedImageUrl = upload.url;
    }

    const totalStock = data.variants.reduce((sum, v) => sum + v.stock, 0);
    const baseWeight = data.variants[0].weightGram;

    const productId = await db.transaction(async (tx) => {
      const categoryId = await resolveOrCreateCategory(tx, data.categoryName);

      const [created] = await tx
        .insert(products)
        .values({
          categoryId,
          name: data.name,
          slug: data.slug,
          description: data.description,
          price: data.price,
          weightGram: baseWeight,
          stock: totalStock,
          imageUrl: uploadedImageUrl,
          isActive: data.isActive,
        })
        .returning({ id: products.id });

      await tx.insert(productVariants).values(
        data.variants.map((v) => ({
          productId: created.id,
          size: v.size,
          dimension: v.dimension,
          price: v.price ?? null,
          weightGram: v.weightGram,
          stock: v.stock,
        }))
      );

      return created.id;
    });

    revalidateTag("products");
    revalidatePath("/");
    revalidatePath("/admin/produk");

    return { ok: true, productId };
  } catch (error: unknown) {
    console.error("createProductAction error:", error);
    return {
      ok: false,
      error: "Gagal menyimpan produk. Coba lagi.",
    };
  }
}

export async function updateProductAction(
  productId: string,
  formData: FormData
): Promise<ProductActionResult> {
  try {
    await assertAdminAction();

    if (!/^[0-9a-f-]{36}$/i.test(productId)) {
      return { ok: false, error: "ID produk tidak valid." };
    }

    const [existingProduct] = await db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!existingProduct) {
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    const parsed = parseFormPayload(formData);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    const { data, imageFile } = parsed;

    const [duplicateSlug] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.slug, data.slug), ne(products.id, productId)))
      .limit(1);

    if (duplicateSlug) {
      return { ok: false, error: "Slug produk sudah digunakan." };
    }

    let nextImageUrl: string | null = data.removeImage
      ? null
      : existingProduct.imageUrl;

    if (imageFile) {
      const upload = await uploadProductImageToBunny(imageFile);
      if (!upload.ok) {
        return { ok: false, error: upload.error };
      }
      nextImageUrl = upload.url;
    }

    const totalStock = data.variants.reduce((sum, v) => sum + v.stock, 0);
    const baseWeight = data.variants[0].weightGram;

    await db.transaction(async (tx) => {
      const categoryId = await resolveOrCreateCategory(tx, data.categoryName);

      await tx
        .update(products)
        .set({
          categoryId,
          name: data.name,
          slug: data.slug,
          description: data.description,
          price: data.price,
          weightGram: baseWeight,
          stock: totalStock,
          imageUrl: nextImageUrl,
          isActive: data.isActive,
          updatedAt: new Date(),
        })
        .where(eq(products.id, productId));

      const existingVariants = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(eq(productVariants.productId, productId));

      const existingIdSet = new Set(existingVariants.map((v) => v.id));
      const keptIds = new Set<string>();

      for (const variant of data.variants) {
        if (variant.id && existingIdSet.has(variant.id)) {
          keptIds.add(variant.id);
          await tx
            .update(productVariants)
            .set({
              size: variant.size,
              dimension: variant.dimension,
              price: variant.price ?? null,
              weightGram: variant.weightGram,
              stock: variant.stock,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, variant.id));
        } else {
          await tx.insert(productVariants).values({
            productId,
            size: variant.size,
            dimension: variant.dimension,
            price: variant.price ?? null,
            weightGram: variant.weightGram,
            stock: variant.stock,
          });
        }
      }

      const toDeleteIds = existingVariants
        .map((v) => v.id)
        .filter((id) => !keptIds.has(id));

      if (toDeleteIds.length > 0) {
        await tx
          .delete(productVariants)
          .where(inArray(productVariants.id, toDeleteIds));
      }
    });

    revalidateTag("products");
    revalidatePath("/");
    revalidatePath(`/produk/${existingProduct.slug}`);
    revalidatePath(`/produk/${data.slug}`);
    revalidatePath("/admin/produk");
    revalidatePath(`/admin/produk/${productId}`);

    return { ok: true, productId };
  } catch (error: unknown) {
    console.error("updateProductAction error:", error);
    return {
      ok: false,
      error: "Gagal memperbarui produk. Coba lagi.",
    };
  }
}

export async function toggleProductActiveAction(
  productId: string,
  isActive: boolean
): Promise<ProductActionResult> {
  try {
    await assertAdminAction();

    if (!/^[0-9a-f-]{36}$/i.test(productId)) {
      return { ok: false, error: "ID produk tidak valid." };
    }

    const [updated] = await db
      .update(products)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(products.id, productId))
      .returning({ slug: products.slug });

    if (!updated) {
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    revalidateTag("products");
    revalidatePath("/");
    revalidatePath(`/produk/${updated.slug}`);
    revalidatePath("/admin/produk");

    return { ok: true, productId };
  } catch (error: unknown) {
    console.error("toggleProductActiveAction error:", error);
    return {
      ok: false,
      error: "Gagal mengubah status produk.",
    };
  }
}
