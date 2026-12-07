import { asc, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { unstable_cache, unstable_noStore as noStore } from "next/cache";
import { db } from "@/db";
import { categories, products, productVariants } from "@/db/schema";
import type { Product } from "@/lib/types";

function mapDbProductToDto(row: {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  category: { name: string };
  variants: {
    id: string;
    size: string;
    dimension: string;
    price: number | null;
    weightGram: number;
    stock: number;
  }[];
}): Product {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category.name,
    description: row.description,
    price: row.price,
    imageUrl: row.imageUrl,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    variants: row.variants.map((variant) => ({
      id: variant.id,
      size: variant.size,
      dimension: variant.dimension,
      price: variant.price,
      weightGram: variant.weightGram,
      stock: variant.stock,
    })),
  };
}

const fetchActiveProductsCached = unstable_cache(
  async (): Promise<Product[]> => {
    const rows = await db.query.products.findMany({
      where: eq(products.isActive, true),
      orderBy: [desc(products.createdAt)],
      with: {
        category: true,
        variants: {
          orderBy: [asc(productVariants.createdAt)],
        },
      },
    });
    return rows.map(mapDbProductToDto);
  },
  ["active-catalog-products"],
  { tags: ["products"], revalidate: 60 }
);

export async function getActiveProducts(): Promise<Product[]> {
  return fetchActiveProductsCached();
}

export async function getActiveProductBySlug(
  slug: string
): Promise<Product | null> {
  const row = await db.query.products.findFirst({
    where: eq(products.slug, slug),
    with: {
      category: true,
      variants: {
        orderBy: [asc(productVariants.createdAt)],
      },
    },
  });

  if (!row || !row.isActive) {
    return null;
  }

  return mapDbProductToDto(row);
}

export async function getAdminProducts(searchQuery?: string): Promise<Product[]> {
  noStore();
  const trimmed = searchQuery?.trim();

  if (!trimmed) {
    const rows = await db.query.products.findMany({
      orderBy: [desc(products.createdAt)],
      with: {
        category: true,
        variants: {
          orderBy: [asc(productVariants.createdAt)],
        },
      },
    });
    return rows.map(mapDbProductToDto);
  }

  // Pencarian server case-insensitive pada nama produk maupun nama kategori (Bab 6.F).
  const matchingIds = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      or(
        ilike(products.name, `%${trimmed}%`),
        ilike(categories.name, `%${trimmed}%`)
      )
    );

  if (matchingIds.length === 0) {
    return [];
  }

  const ids = matchingIds.map((item) => item.id);
  const rows = await db.query.products.findMany({
    where: inArray(products.id, ids),
    orderBy: [desc(products.createdAt)],
    with: {
      category: true,
      variants: {
        orderBy: [asc(productVariants.createdAt)],
      },
    },
  });

  return rows.map(mapDbProductToDto);
}

export async function getAdminProductById(id: string): Promise<Product | null> {
  noStore();
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return null;
  }

  const row = await db.query.products.findFirst({
    where: eq(products.id, id),
    with: {
      category: true,
      variants: {
        orderBy: [asc(productVariants.createdAt)],
      },
    },
  });

  return row ? mapDbProductToDto(row) : null;
}

export async function getAllCategoryNames(): Promise<string[]> {
  noStore();
  const rows = await db
    .select({ name: categories.name })
    .from(categories)
    .orderBy(asc(categories.name));
  return rows.map((row) => row.name);
}
