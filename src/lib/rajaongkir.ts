import { z } from "zod";
import type { CityOption, ShippingServiceOption } from "@/lib/types";

const DEFAULT_BASE_URL = "https://rajaongkir.komerce.id/api/v1";

const rawDestinationItemSchema = z.object({
  id: z.union([z.number(), z.string()]),
  label: z.string().optional(),
  city_name: z.string().optional(),
  province_name: z.string().optional(),
  district_name: z.string().optional(),
  subdistrict_name: z.string().optional(),
  zip_code: z.string().optional(),
});

const destinationResponseSchema = z.object({
  data: z.array(rawDestinationItemSchema).optional().default([]),
});

const rawCostItemSchema = z.object({
  name: z.string().optional(),
  code: z.string().optional(),
  service: z.string(),
  description: z.string().optional().default(""),
  cost: z.coerce.number().int().nonnegative(),
  etd: z.string().optional().default(""),
});

const costResponseSchema = z.object({
  data: z.array(rawCostItemSchema).optional().default([]),
});

export function getAllowedCouriers(): string[] {
  const configured = process.env.RAJAONGKIR_COURIERS ?? "jne,jnt,sicepat";
  return configured
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function getRajaOngkirConfig(): {
  baseUrl: string;
  apiKey: string;
  originCityId: string;
} | null {
  const baseUrl = (process.env.RAJAONGKIR_BASE_URL ?? DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  );
  const apiKey = process.env.RAJAONGKIR_API_KEY?.trim() ?? "";
  const originCityId = process.env.TOKO_ORIGIN_CITY_ID?.trim() ?? "";

  if (!apiKey) {
    return null;
  }

  return { baseUrl, apiKey, originCityId };
}

export async function searchDestinationCities(
  query: string
): Promise<{ ok: true; cities: CityOption[] } | { ok: false; error: string }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { ok: true, cities: [] };
  }

  const config = getRajaOngkirConfig();
  if (!config) {
    console.error("RajaOngkir: RAJAONGKIR_API_KEY belum dikonfigurasi.");
    return {
      ok: false,
      error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
    };
  }

  try {
    const url = `${config.baseUrl}/destination/domestic-destination?search=${encodeURIComponent(trimmed)}&limit=15&offset=0`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        key: config.apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      console.error("RajaOngkir search error:", response.status, text);
      return {
        ok: false,
        error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
      };
    }

    const json: unknown = await response.json();
    const parsed = destinationResponseSchema.safeParse(json);
    if (!parsed.success) {
      console.error("RajaOngkir search parse gagal:", parsed.error.flatten());
      return {
        ok: false,
        error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
      };
    }

    const cities: CityOption[] = parsed.data.data.map((item) => {
      const cityName = item.city_name ?? item.label ?? "";
      const provinceName = item.province_name ?? "";
      const districtName = item.district_name ?? item.subdistrict_name;
      const composedLabel =
        item.label ??
        [districtName, cityName, provinceName].filter(Boolean).join(", ");

      return {
        id: String(item.id),
        label: composedLabel,
        cityName,
        provinceName,
        districtName,
      };
    });

    return { ok: true, cities };
  } catch (error: unknown) {
    console.error("RajaOngkir search exception:", error);
    return {
      ok: false,
      error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
    };
  }
}

export async function calculateDomesticShippingCost(params: {
  destinationCityId: string;
  weightGram: number;
  courier: string;
}): Promise<
  { ok: true; services: ShippingServiceOption[] } | { ok: false; error: string }
> {
  const allowedCouriers = getAllowedCouriers();
  const courierCode = params.courier.trim().toLowerCase();

  if (!allowedCouriers.includes(courierCode)) {
    return { ok: false, error: "Kurir yang dipilih tidak tersedia." };
  }

  const config = getRajaOngkirConfig();
  if (!config || !config.originCityId) {
    console.error(
      "RajaOngkir: RAJAONGKIR_API_KEY atau TOKO_ORIGIN_CITY_ID belum dikonfigurasi."
    );
    return {
      ok: false,
      error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
    };
  }

  const safeWeight = Math.max(1, Math.trunc(params.weightGram));

  try {
    const body = new URLSearchParams({
      origin: config.originCityId,
      destination: params.destinationCityId,
      weight: String(safeWeight),
      courier: courierCode,
      price: "lowest",
    });

    const response = await fetch(`${config.baseUrl}/calculate/domestic-cost`, {
      method: "POST",
      headers: {
        key: config.apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: body.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      console.error("RajaOngkir cost error:", response.status, text);
      return {
        ok: false,
        error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
      };
    }

    const json: unknown = await response.json();
    const parsed = costResponseSchema.safeParse(json);
    if (!parsed.success) {
      console.error("RajaOngkir cost parse gagal:", parsed.error.flatten());
      return {
        ok: false,
        error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
      };
    }

    const services: ShippingServiceOption[] = parsed.data.data
      .filter((item) => item.cost > 0)
      .map((item) => ({
        courier: (item.code ?? courierCode).toLowerCase(),
        courierName: item.name ?? courierCode.toUpperCase(),
        service: item.service,
        description: item.description || item.service,
        etd: item.etd || "-",
        cost: Math.trunc(item.cost),
      }));

    if (services.length === 0) {
      return {
        ok: false,
        error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
      };
    }

    return { ok: true, services };
  } catch (error: unknown) {
    console.error("RajaOngkir cost exception:", error);
    return {
      ok: false,
      error: "Ongkos kirim belum tersedia. Coba lagi beberapa saat.",
    };
  }
}
