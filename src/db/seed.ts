import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { db, pool } from "./index";
import {
  account,
  categories,
  discountCodes,
  products,
  productVariants,
  user,
} from "./schema";

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD?.trim();

  if (!email || !password) {
    process.stdout.write(
      "Melewati seed admin: SEED_ADMIN_EMAIL atau SEED_ADMIN_PASSWORD belum diisi di .env.\n"
    );
    return;
  }

  if (password.length < 8) {
    throw new Error("SEED_ADMIN_PASSWORD minimal harus 8 karakter.");
  }

  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (existing) {
    process.stdout.write(`Akun admin sudah ada untuk ${email}.\n`);
    return;
  }

  const userId = crypto.randomUUID();
  const accountId = crypto.randomUUID();
  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      name: "Admin E-Storez71",
      email,
      emailVerified: true,
      role: "admin",
    });

    await tx.insert(account).values({
      id: accountId,
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });
  });

  process.stdout.write(`Akun admin berhasil dibuat untuk ${email}.\n`);
}

async function seedCatalogAndDiscounts() {
  const existingProducts = await db
    .select({ id: products.id })
    .from(products)
    .limit(1);

  if (existingProducts.length > 0) {
    process.stdout.write("Data produk awal sudah tersedia.\n");
    return;
  }

  const initialCategories = ["Perlengkapan", "Aksesoris", "Pakaian"];
  const categoryIdByLower = new Map<string, string>();

  for (const name of initialCategories) {
    const lower = name.toLowerCase();
    const [existing] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.nameLower, lower))
      .limit(1);

    if (existing) {
      categoryIdByLower.set(lower, existing.id);
    } else {
      const [inserted] = await db
        .insert(categories)
        .values({ name, nameLower: lower })
        .returning({ id: categories.id });
      categoryIdByLower.set(lower, inserted.id);
    }
  }

  const seedProducts = [
    {
      name: "Tumbler Stainless 500ml",
      slug: "tumbler-stainless-500ml",
      category: "perlengkapan",
      description:
        "Tumbler berbahan stainless steel food grade 304 dengan dinding ganda yang menjaga suhu minuman panas hingga 8 jam dan dingin hingga 12 jam. Tutup ulir dilengkapi karet silikon anti bocor sehingga aman dibawa di dalam tas.",
      price: 85000,
      imageUrl: null,
      isActive: true,
      variants: [
        { size: "500ml", dimension: "Standar", weightGram: 350, stock: 24 },
        { size: "500ml", dimension: "Matte Hitam", weightGram: 360, stock: 0 },
      ],
    },
    {
      name: "Totebag Kanvas Polos",
      slug: "totebag-kanvas-polos",
      category: "aksesoris",
      description:
        "Tas bahu harian dari kain kanvas katun 12 oz dengan jahitan ganda pada tali pegangan. Muat laptop ukuran 14 inci, buku catatan, dan perlengkapan harian lainnya dengan penutup ritsleting utama.",
      price: 45000,
      imageUrl: null,
      isActive: true,
      variants: [
        { size: "Standar", dimension: "35x40 cm", weightGram: 150, stock: 40 },
        { size: "Besar", dimension: "40x45 cm", weightGram: 200, stock: 20 },
      ],
    },
    {
      name: "Kemeja Flanel Kotak",
      slug: "kemeja-flanel-kotak",
      category: "pakaian",
      description:
        "Kemeja lengan panjang berbahan flanel katun lembut yang nyaman dipakai untuk aktivitas santai maupun kerja kasual. Dilengkapi satu saku dada dan kancing penuh pada bagian depan.",
      price: 139000,
      imageUrl: null,
      isActive: true,
      variants: [
        { size: "M", dimension: "Reguler", weightGram: 400, stock: 0 },
        { size: "L", dimension: "Reguler", weightGram: 420, stock: 0 },
      ],
    },
  ];

  for (const item of seedProducts) {
    const categoryId = categoryIdByLower.get(item.category);
    if (!categoryId) continue;

    const totalStock = item.variants.reduce((sum, v) => sum + v.stock, 0);
    const baseWeight = item.variants[0]?.weightGram ?? 1;

    await db.transaction(async (tx) => {
      const [insertedProduct] = await tx
        .insert(products)
        .values({
          categoryId,
          name: item.name,
          slug: item.slug,
          description: item.description,
          price: item.price,
          weightGram: baseWeight,
          stock: totalStock,
          imageUrl: item.imageUrl,
          isActive: item.isActive,
        })
        .returning({ id: products.id });

      await tx.insert(productVariants).values(
        item.variants.map((v) => ({
          productId: insertedProduct.id,
          size: v.size,
          dimension: v.dimension,
          weightGram: v.weightGram,
          stock: v.stock,
        }))
      );
    });
  }

  const endOfYear = new Date(`${new Date().getFullYear()}-12-31T23:59:59+07:00`);
  const seedDiscounts = [
    {
      code: "HEMAT10",
      type: "persen" as const,
      value: 10,
      expiresAt: endOfYear,
      isActive: true,
    },
    {
      code: "POTONG20K",
      type: "nominal" as const,
      value: 20000,
      expiresAt: endOfYear,
      isActive: true,
    },
  ];

  for (const disc of seedDiscounts) {
    await db
      .insert(discountCodes)
      .values(disc)
      .onConflictDoNothing({ target: discountCodes.code });
  }

  process.stdout.write("Data produk contoh dan kode diskon awal berhasil dibuat.\n");
}

async function main() {
  try {
    await seedAdmin();
    await seedCatalogAndDiscounts();
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Gagal menjalankan seed: ${error instanceof Error ? error.message : String(error)}\n`
  );
  process.exit(1);
});
