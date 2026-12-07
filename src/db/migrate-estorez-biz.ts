import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import { uploadProductImageToBunny } from "../lib/bunny";
import { db, pool } from "./index";
import { categories, products, productVariants } from "./schema";

interface WcTerm {
  name: string;
  slug: string;
}

interface WcAttribute {
  name: string;
  terms: WcTerm[];
}

interface WcVariationRef {
  id: number;
  attributes: { name: string; value: string }[];
}

interface WcProduct {
  id: number;
  name: string;
  slug: string;
  type: "simple" | "variable";
  description: string;
  short_description: string;
  prices: { price: string };
  weight: string;
  is_in_stock: boolean;
  stock_availability: { text: string; class: string };
  images: { src: string; name: string }[];
  categories: { id: number; name: string; slug: string }[];
  attributes: WcAttribute[];
  variations: WcVariationRef[];
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&#8211;|&ndash;/gi, "-")
    .replace(/&#8212;|&mdash;/gi, "-")
    .replace(/&#8216;|&#8217;/gi, "'")
    .replace(/&#8220;|&#8221;/gi, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function htmlToPlainText(html: string): string {
  const normalized = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<\/li>/gi, "\n")
    .replace(/<[^>]+>/g, "");

  return decodeHtmlEntities(normalized)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 4000);
}

function parseStockCount(text: string | undefined, isInStock: boolean): number {
  if (!isInStock) return 0;
  const match = text?.match(/(\d+)\s+in\s+stock/i);
  if (match) {
    return Math.max(0, Number.parseInt(match[1], 10));
  }
  return 10;
}

function mapCategoryName(wcCategoryName: string | undefined): "Herbal" | "Skincare" {
  const normalized = (wcCategoryName ?? "").trim().toLowerCase();
  if (normalized === "herbal") {
    return "Herbal";
  }
  return "Skincare";
}

function extractSimpleSize(name: string): string {
  const match = name.match(/\b(\d+(?:[.,]\d+)?\s*(?:gr?|ml|capsule|kapsul))\b/i);
  return match ? match[1] : "Standar";
}

async function downloadAndUploadToBunny(
  imageUrl: string | undefined,
  slug: string
): Promise<string | null> {
  if (!imageUrl) return null;

  const response = await fetch(imageUrl, {
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    console.warn(`Gagal unduh gambar ${imageUrl}: HTTP ${response.status}`);
    return null;
  }

  const contentTypeHeader =
    response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ??
    "";
  const mime =
    contentTypeHeader === "image/jpg" ? "image/jpeg" : contentTypeHeader;

  if (!["image/jpeg", "image/png", "image/webp"].includes(mime)) {
    console.warn(`Format gambar tidak didukung (${mime}) untuk ${slug}`);
    return null;
  }

  const arrayBuffer = await response.arrayBuffer();
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const file = new File([arrayBuffer], `${slug}.${ext}`, { type: mime });

  const upload = await uploadProductImageToBunny(file);
  if (!upload.ok) {
    console.warn(`Upload Bunny gagal untuk ${slug}: ${upload.error}`);
    return null;
  }

  return upload.url;
}

async function ensureCategory(name: "Herbal" | "Skincare"): Promise<string> {
  const lower = name.toLowerCase();
  const [existing] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.nameLower, lower))
    .limit(1);

  if (existing) return existing.id;

  const [created] = await db
    .insert(categories)
    .values({ name, nameLower: lower })
    .returning({ id: categories.id });

  return created.id;
}

async function main() {
  try {
    const res = await fetch(
      "https://estorez.biz.id/wp-json/wc/store/v1/products?per_page=100",
      { signal: AbortSignal.timeout(20000) }
    );
    if (!res.ok) {
      throw new Error(`Gagal mengambil produk dari estorez.biz.id: HTTP ${res.status}`);
    }

    const wcProducts = (await res.json()) as WcProduct[];
    process.stdout.write(`Ditemukan ${wcProducts.length} produk di estorez.biz.id.\n`);

    // Hapus produk & kategori dummy awal agar katalog bersih.
    const dummySlugs = [
      "tumbler-stainless-500ml",
      "totebag-kanvas-polos",
      "kemeja-flanel-kotak",
    ];
    await db.delete(products).where(inArray(products.slug, dummySlugs));
    await db
      .delete(categories)
      .where(inArray(categories.nameLower, ["perlengkapan", "aksesoris", "pakaian"]));

    const herbalId = await ensureCategory("Herbal");
    const skincareId = await ensureCategory("Skincare");
    const categoryIdMap = { Herbal: herbalId, Skincare: skincareId };

    for (const wcProd of wcProducts) {
      const targetCategory = mapCategoryName(wcProd.categories[0]?.name);
      const categoryId = categoryIdMap[targetCategory];
      const cleanName = decodeHtmlEntities(wcProd.name).trim();
      const plainDesc = htmlToPlainText(
        wcProd.description || wcProd.short_description || cleanName
      );
      const bunnyImageUrl = await downloadAndUploadToBunny(
        wcProd.images[0]?.src,
        wcProd.slug
      );

      const termLabelBySlug = new Map<string, string>();
      for (const attr of wcProd.attributes) {
        for (const term of attr.terms) {
          termLabelBySlug.set(term.slug, decodeHtmlEntities(term.name));
        }
      }

      const variantRows: {
        size: string;
        dimension: string;
        price: number | null;
        weightGram: number;
        stock: number;
      }[] = [];

      if (wcProd.type === "variable" && wcProd.variations.length > 0) {
        for (const vRef of wcProd.variations) {
          const vRes = await fetch(
            `https://estorez.biz.id/wp-json/wc/store/v1/products/${vRef.id}`,
            { signal: AbortSignal.timeout(15000) }
          );
          if (!vRes.ok) {
            throw new Error(`Gagal memuat varian ${vRef.id}: HTTP ${vRes.status}`);
          }
          const vData = (await vRes.json()) as WcProduct;
          const attrValueSlug = vRef.attributes[0]?.value ?? "";
          const label =
            termLabelBySlug.get(attrValueSlug) ??
            (attrValueSlug.replace(/-/g, " ") || "Standar");
          const vPrice = Math.max(1, Number.parseInt(vData.prices.price, 10) || 1);
          const vWeight = Math.max(1, Number.parseInt(vData.weight, 10) || 1000);
          const vStock = parseStockCount(
            vData.stock_availability?.text,
            vData.is_in_stock
          );

          variantRows.push({
            size: label,
            dimension: "",
            price: vPrice,
            weightGram: vWeight,
            stock: vStock,
          });
        }
      } else {
        const sWeight = Math.max(1, Number.parseInt(wcProd.weight, 10) || 1000);
        const sStock = parseStockCount(
          wcProd.stock_availability?.text,
          wcProd.is_in_stock
        );
        variantRows.push({
          size: extractSimpleSize(cleanName),
          dimension: "",
          price: null,
          weightGram: sWeight,
          stock: sStock,
        });
      }

      const basePrice = Math.min(
        ...variantRows.map(
          (v) => v.price ?? Math.max(1, Number.parseInt(wcProd.prices.price, 10) || 1)
        )
      );
      const totalStock = variantRows.reduce((sum, v) => sum + v.stock, 0);
      const baseWeight = variantRows[0]?.weightGram ?? 1000;

      // Cek apakah semua varian punya harga yang sama; jika sama, simpan price: null di varian.
      const allSamePrice = variantRows.every(
        (v) => (v.price ?? basePrice) === basePrice
      );
      const normalizedVariants = variantRows.map((v) => ({
        ...v,
        price: allSamePrice ? null : v.price,
      }));

      await db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ id: products.id })
          .from(products)
          .where(eq(products.slug, wcProd.slug))
          .limit(1);

        if (existing) {
          await tx
            .update(products)
            .set({
              categoryId,
              name: cleanName,
              description: plainDesc,
              price: basePrice,
              weightGram: baseWeight,
              stock: totalStock,
              imageUrl: bunnyImageUrl,
              isActive: true,
              updatedAt: new Date(),
            })
            .where(eq(products.id, existing.id));

          await tx
            .delete(productVariants)
            .where(eq(productVariants.productId, existing.id));

          await tx.insert(productVariants).values(
            normalizedVariants.map((v) => ({
              productId: existing.id,
              ...v,
            }))
          );
        } else {
          const [inserted] = await tx
            .insert(products)
            .values({
              categoryId,
              name: cleanName,
              slug: wcProd.slug,
              description: plainDesc,
              price: basePrice,
              weightGram: baseWeight,
              stock: totalStock,
              imageUrl: bunnyImageUrl,
              isActive: true,
            })
            .returning({ id: products.id });

          await tx.insert(productVariants).values(
            normalizedVariants.map((v) => ({
              productId: inserted.id,
              ...v,
            }))
          );
        }
      });

      process.stdout.write(
        `OK [${targetCategory}] ${cleanName} (${normalizedVariants.length} varian, gambar: ${bunnyImageUrl ?? "none"})\n`
      );
    }

    process.stdout.write("Migrasi produk dari estorez.biz.id selesai.\n");
  } finally {
    await pool.end();
  }
}

main().catch((err: unknown) => {
  process.stderr.write(
    `Migrasi gagal: ${err instanceof Error ? err.message : String(err)}\n`
  );
  process.exit(1);
});
