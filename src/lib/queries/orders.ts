import { desc, eq, sql } from "drizzle-orm";
import { unstable_noStore as noStore } from "next/cache";
import { db } from "@/db";
import { discountCodes, orders, products } from "@/db/schema";
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  PublicOrderPaymentSummary,
  VirtualAccountBank,
} from "@/lib/types";

const VALID_BANKS = new Set<string>(["bca", "bni", "bri", "mandiri"]);

export function mapDbOrderToDto(row: {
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
  paymentBank: string | null;
  paymentGatewayRef: string | null;
  paymentInstruction: string | null;
  paidAt: Date | null;
  emailSentAt: Date | null;
  createdAt: Date;
  items: {
    id: string;
    productId: string | null;
    variantId: string | null;
    productName: string;
    variantLabel: string;
    unitPrice: number;
    weightGram: number;
    quantity: number;
  }[];
}): Order {
  const bank =
    row.paymentBank && VALID_BANKS.has(row.paymentBank)
      ? (row.paymentBank as VirtualAccountBank)
      : null;

  return {
    id: row.id,
    code: row.code,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    shippingAddress: row.shippingAddress,
    destinationCityId: row.destinationCityId,
    destinationCityName: row.destinationCityName,
    courier: row.courier,
    courierService: row.courierService,
    totalWeightGram: row.totalWeightGram,
    subtotal: row.subtotal,
    discountCode: row.discountCode,
    discountAmount: row.discountAmount,
    shippingCost: row.shippingCost,
    total: row.total,
    status: row.status,
    paymentMethod: row.paymentMethod,
    paymentBank: bank,
    paymentGatewayRef: row.paymentGatewayRef,
    paymentInstruction: row.paymentInstruction,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    emailSentAt: row.emailSentAt ? row.emailSentAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    items: row.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      variantId: item.variantId,
      productName: item.productName,
      variantLabel: item.variantLabel,
      unitPrice: item.unitPrice,
      weightGram: item.weightGram,
      quantity: item.quantity,
    })),
  };
}

export async function getAdminOrders(): Promise<Order[]> {
  noStore();
  const rows = await db.query.orders.findMany({
    orderBy: [desc(orders.createdAt)],
    with: {
      items: true,
    },
  });
  return rows.map(mapDbOrderToDto);
}

export async function getAdminOrderById(id: string): Promise<Order | null> {
  noStore();
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return null;
  }

  const row = await db.query.orders.findFirst({
    where: eq(orders.id, id),
    with: {
      items: true,
    },
  });

  return row ? mapDbOrderToDto(row) : null;
}

export async function getPublicOrderPaymentByCode(
  code: string
): Promise<PublicOrderPaymentSummary | null> {
  noStore();
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return null;

  const row = await db.query.orders.findFirst({
    where: eq(orders.code, cleanCode),
    with: {
      items: true,
    },
  });

  if (!row) return null;

  const dto = mapDbOrderToDto(row);
  return {
    code: dto.code,
    destinationCityName: dto.destinationCityName,
    courier: dto.courier,
    courierService: dto.courierService,
    totalWeightGram: dto.totalWeightGram,
    subtotal: dto.subtotal,
    discountCode: dto.discountCode,
    discountAmount: dto.discountAmount,
    shippingCost: dto.shippingCost,
    total: dto.total,
    status: dto.status,
    paymentMethod: dto.paymentMethod,
    paymentBank: dto.paymentBank,
    paymentInstruction: dto.paymentInstruction,
    paidAt: dto.paidAt,
    createdAt: dto.createdAt,
    items: dto.items,
  };
}

export interface DashboardSummary {
  countsByStatus: Record<OrderStatus, number>;
  totalOrders: number;
  activeProductsCount: number;
  totalProductsCount: number;
  activeDiscountsCount: number;
  recentOrders: Order[];
}

export async function getAdminDashboardSummary(): Promise<DashboardSummary> {
  noStore();

  const [statusRows, productCounts, discountCounts, recentOrderRows] =
    await Promise.all([
      db
        .select({
          status: orders.status,
          count: sql<number>`count(*)::int`,
        })
        .from(orders)
        .groupBy(orders.status),
      db
        .select({
          total: sql<number>`count(*)::int`,
          active: sql<number>`count(*) filter (where ${products.isActive} = true)::int`,
        })
        .from(products),
      db
        .select({
          active: sql<number>`count(*) filter (where ${discountCodes.isActive} = true and ${discountCodes.expiresAt} > now())::int`,
        })
        .from(discountCodes),
      db.query.orders.findMany({
        orderBy: [desc(orders.createdAt)],
        limit: 5,
        with: {
          items: true,
        },
      }),
    ]);

  const countsByStatus: Record<OrderStatus, number> = {
    menunggu_pembayaran: 0,
    dibayar: 0,
    dikirim: 0,
    selesai: 0,
    dibatalkan: 0,
  };

  let totalOrders = 0;
  for (const row of statusRows) {
    countsByStatus[row.status] = row.count;
    totalOrders += row.count;
  }

  return {
    countsByStatus,
    totalOrders,
    activeProductsCount: productCounts[0]?.active ?? 0,
    totalProductsCount: productCounts[0]?.total ?? 0,
    activeDiscountsCount: discountCounts[0]?.active ?? 0,
    recentOrders: recentOrderRows.map(mapDbOrderToDto),
  };
}
