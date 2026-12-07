import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateDomesticShippingCost } from "@/lib/rajaongkir";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const costRequestSchema = z.object({
  destinationCityId: z.string().trim().min(1, "Kota tujuan wajib dipilih."),
  weightGram: z.coerce.number().int().min(1, "Berat minimal 1 gram."),
  courier: z.string().trim().min(2, "Kurir wajib dipilih."),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit(`shipping-cost:${ip}`, 30, 60_000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan cek ongkir. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = costRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Parameter ongkos kirim tidak valid.",
        },
        { status: 400 }
      );
    }

    const result = await calculateDomesticShippingCost(parsed.data);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    return NextResponse.json({ services: result.services });
  } catch (error: unknown) {
    console.error("POST /api/shipping/cost error:", error);
    return NextResponse.json(
      { error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat." },
      { status: 500 }
    );
  }
}
