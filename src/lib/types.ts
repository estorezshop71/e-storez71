export type OrderStatus =
  | "menunggu_pembayaran"
  | "dibayar"
  | "dikirim"
  | "selesai"
  | "dibatalkan";

export type PaymentMethod = "qris" | "transfer_bank" | "va";
export type VirtualAccountBank = "bca" | "bni" | "bri" | "mandiri";
export type DiscountType = "persen" | "nominal";
export type CourierCode = "jne" | "jnt" | "sicepat";

export interface ProductVariant {
  id: string;
  size: string;
  dimension: string;
  price: number | null;
  weightGram: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  imageUrl: string | null;
  isActive: boolean;
  variants: ProductVariant[];
  createdAt: string;
}

export interface CartStorageItem {
  slug: string;
  variant_id: string;
  quantity: number;
}

export interface ResolvedCartItem {
  slug: string;
  variantId: string;
  quantity: number;
  productId: string;
  productName: string;
  productImageUrl: string | null;
  category: string;
  unitPrice: number;
  variantLabel: string;
  weightGram: number;
  stock: number;
  lineTotal: number;
  lineWeightGram: number;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  variantLabel: string;
  unitPrice: number;
  weightGram: number;
  quantity: number;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  destinationCityId: string;
  destinationCityName: string;
  courier: string;
  courierService: string;
  totalWeightGram: number;
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingCost: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentBank: VirtualAccountBank | null;
  paymentGatewayRef: string | null;
  paymentInstruction: string | null;
  paidAt: string | null;
  emailSentAt: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface PublicOrderPaymentSummary {
  code: string;
  destinationCityName: string;
  courier: string;
  courierService: string;
  totalWeightGram: number;
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  shippingCost: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentBank: VirtualAccountBank | null;
  paymentInstruction: string | null;
  paidAt: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface DiscountCode {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  expiresAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface CityOption {
  id: string;
  label: string;
  cityName: string;
  provinceName: string;
  districtName?: string;
}

export interface ShippingServiceOption {
  courier: string;
  courierName: string;
  service: string;
  description: string;
  etd: string;
  cost: number;
}

export function formatVariantLabel(
  variant: Pick<ProductVariant, "size" | "dimension">
): string {
  const parts = [variant.size.trim(), variant.dimension.trim()].filter(Boolean);
  return parts.join(" / ");
}

export function getProductTotalStock(product: Pick<Product, "variants">): number {
  return product.variants.reduce((total, variant) => total + variant.stock, 0);
}

export function getProductBaseWeight(product: Pick<Product, "variants">): number {
  if (product.variants.length === 0) return 0;
  return product.variants[0].weightGram;
}

export function getVariantPrice(
  productPrice: number,
  variant?: Pick<ProductVariant, "price"> | null
): number {
  return variant?.price ?? productPrice;
}

export function getProductPriceRange(
  product: Pick<Product, "price" | "variants">
): { min: number; max: number } {
  if (product.variants.length === 0) {
    return { min: product.price, max: product.price };
  }
  const prices = product.variants.map((v) => v.price ?? product.price);
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  menunggu_pembayaran: "Menunggu Pembayaran",
  dibayar: "Dibayar",
  dikirim: "Dikirim",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const ALLOWED_ADMIN_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  menunggu_pembayaran: ["dibayar", "dibatalkan"],
  dibayar: ["dikirim"],
  dikirim: ["selesai"],
  selesai: [],
  dibatalkan: [],
};

export const VA_BANKS: {
  code: VirtualAccountBank;
  label: string;
  description: string;
}[] = [
  {
    code: "bca",
    label: "BCA Virtual Account",
    description: "Transfer lewat m-BCA, KlikBCA, atau ATM BCA",
  },
  {
    code: "bni",
    label: "BNI Virtual Account",
    description: "Transfer lewat BNI Mobile Banking atau ATM BNI",
  },
  {
    code: "bri",
    label: "BRI Virtual Account",
    description: "Transfer lewat BRImo atau ATM BRI",
  },
  {
    code: "mandiri",
    label: "Mandiri Virtual Account",
    description: "Transfer lewat Livin' by Mandiri atau ATM Mandiri",
  },
];

export const COURIER_LABELS: Record<string, string> = {
  jne: "JNE",
  jnt: "J&T Express",
  sicepat: "SiCepat",
};

export function getCourierLabel(code: string): string {
  return COURIER_LABELS[code.toLowerCase()] ?? code.toUpperCase();
}
