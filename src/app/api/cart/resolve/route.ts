import { NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { categories, products, productVariants } from "@/db/schema";
import { formatVariantLabel, type ResolvedCartItem } from "@/lib/types";

const resolveCartSchema = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1),
        variant_id: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .max(50),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = resolveCartSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Format data keranjang tidak valid." },
        { status: 400 }
      );
    }

    if (parsed.data.items.length === 0) {
      return NextResponse.json({ items: [], removedCount: 0 });
    }

    const validUuidItems = parsed.data.items.filter((item) =>
      /^[0-9a-f-]{36}$/i.test(item.variant_id)
    );
    const invalidFormatCount = parsed.data.items.length - validUuidItems.length;

    if (validUuidItems.length === 0) {
      return NextResponse.json({
        items: [],
        removedCount: parsed.data.items.length,
      });
    }

    const variantIds = Array.from(
      new Set(validUuidItems.map((item) => item.variant_id))
    );

    const rows = await db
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
        productImageUrl: products.imageUrl,
        productIsActive: products.isActive,
        categoryName: categories.name,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(inArray(productVariants.id, variantIds));

    const rowByVariantId = new Map(rows.map((row) => [row.variantId, row]));

    const resolved: ResolvedCartItem[] = [];
    let removedCount = invalidFormatCount;

    for (const entry of validUuidItems) {
      const row = rowByVariantId.get(entry.variant_id);
      if (!row || !row.productIsActive || row.productSlug !== entry.slug) {
        removedCount += 1;
        continue;
      }

      const clampedQuantity =
        row.stock > 0 ? Math.max(1, Math.min(entry.quantity, row.stock)) : 0;

      if (clampedQuantity === 0) {
        removedCount += 1;
        continue;
      }

      const unitPrice = row.variantPrice ?? row.productPrice;

      resolved.push({
        slug: row.productSlug,
        variantId: row.variantId,
        quantity: clampedQuantity,
        productId: row.productId,
        productName: row.productName,
        productImageUrl: row.productImageUrl,
        category: row.categoryName,
        unitPrice,
        variantLabel: formatVariantLabel({
          size: row.size,
          dimension: row.dimension,
        }),
        weightGram: row.weightGram,
        stock: row.stock,
        lineTotal: unitPrice * clampedQuantity,
        lineWeightGram: row.weightGram * clampedQuantity,
      });
    }

    return NextResponse.json({
      items: resolved,
      removedCount,
    });
  } catch (error: unknown) {
    console.error("POST /api/cart/resolve error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data keranjang terbaru." },
      { status: 500 }
    );
  }
}
