import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  const formatted = new Intl.NumberFormat("id-ID").format(Math.trunc(amount));
  return `Rp${formatted}`;
}

export function formatBerat(weightGram: number): string {
  if (weightGram >= 1000 && weightGram % 1000 === 0) {
    return `${weightGram / 1000} kg`;
  }
  return `${new Intl.NumberFormat("id-ID").format(weightGram)} gram`;
}

export function formatTanggal(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatTanggalWaktu(isoDate: string): string {
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function calculateDiscountAmount(
  subtotal: number,
  type: "persen" | "nominal",
  value: number
): number {
  const rawDiscount =
    type === "persen" ? Math.floor((subtotal * value) / 100) : value;
  return Math.max(0, Math.min(rawDiscount, subtotal));
}
