import { NextResponse } from "next/server";
import { searchDestinationCities } from "@/lib/rajaongkir";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const limitResult = checkRateLimit(`shipping-cities:${ip}`, 30, 60_000);
  if (!limitResult.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan pencarian kota. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";

  if (query.trim().length < 2) {
    return NextResponse.json({ cities: [] });
  }

  const result = await searchDestinationCities(query);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  return NextResponse.json({ cities: result.cities });
}
