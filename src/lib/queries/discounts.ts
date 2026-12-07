import { desc } from "drizzle-orm";
import { unstable_noStore as noStore } from "next/cache";
import { db } from "@/db";
import { discountCodes } from "@/db/schema";
import type { DiscountCode } from "@/lib/types";

export async function getAdminDiscounts(): Promise<DiscountCode[]> {
  noStore();
  const rows = await db
    .select()
    .from(discountCodes)
    .orderBy(desc(discountCodes.createdAt));

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    type: row.type,
    value: row.value,
    expiresAt: row.expiresAt.toISOString(),
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  }));
}
