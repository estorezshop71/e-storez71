import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { mapDbOrderToDto } from "@/lib/queries/orders";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const lookupSchema = z.object({
  orderCode: z.string().trim().min(3, "Nomor pesanan wajib diisi."),
  email: z.string().trim().toLowerCase().email("Masukkan alamat email yang valid."),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit(`order-lookup:${ip}`, 10, 60_000);

  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan, coba lagi sebentar" },
      { status: 429 }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = lookupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Nomor pesanan dan email wajib diisi.",
        },
        { status: 400 }
      );
    }

    const codeNormalized = parsed.data.orderCode.toUpperCase();
    const emailNormalized = parsed.data.email.toLowerCase();

    const row = await db.query.orders.findFirst({
      where: and(
        eq(orders.code, codeNormalized),
        eq(sql`lower(${orders.customerEmail})`, emailNormalized)
      ),
      with: {
        items: true,
      },
    });

    if (!row) {
      return NextResponse.json(
        {
          error:
            "Pesanan tidak ditemukan. Periksa kembali nomor pesanan dan email Anda.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ order: mapDbOrderToDto(row) });
  } catch (error: unknown) {
    console.error("POST /api/orders/lookup error:", error);
    return NextResponse.json(
      { error: "Gagal mencari pesanan. Coba lagi beberapa saat." },
      { status: 500 }
    );
  }
}
