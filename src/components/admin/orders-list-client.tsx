"use client";

import * as React from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/order-status-badge";
import {
  ORDER_STATUS_LABEL,
  type Order,
  type OrderStatus,
} from "@/lib/types";
import { cn, formatRupiah, formatTanggal } from "@/lib/utils";

const STATUS_FILTERS: { value: "semua" | OrderStatus; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "menunggu_pembayaran", label: ORDER_STATUS_LABEL.menunggu_pembayaran },
  { value: "dibayar", label: ORDER_STATUS_LABEL.dibayar },
  { value: "dikirim", label: ORDER_STATUS_LABEL.dikirim },
  { value: "selesai", label: ORDER_STATUS_LABEL.selesai },
  { value: "dibatalkan", label: ORDER_STATUS_LABEL.dibatalkan },
];

interface AdminOrdersListClientProps {
  orders: Order[];
}

export function AdminOrdersListClient({ orders }: AdminOrdersListClientProps) {
  const [selectedStatus, setSelectedStatus] = React.useState<
    "semua" | OrderStatus
  >("semua");

  const filteredOrders = React.useMemo(() => {
    if (selectedStatus === "semua") return orders;
    return orders.filter((order) => order.status === selectedStatus);
  }, [orders, selectedStatus]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold text-ink-primary sm:text-[32px]">
          Daftar Pesanan
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Pantau seluruh pesanan pelanggan dan perbarui status pengiriman.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Filter status pesanan"
        className="flex flex-wrap gap-2"
      >
        {STATUS_FILTERS.map((filter) => {
          const isActive = selectedStatus === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedStatus(filter.value)}
              className={cn(
                "rounded-[8px] border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer",
                isActive
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-border-default bg-surface-card text-ink-secondary hover:bg-surface-page hover:text-ink-primary"
              )}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-4 sm:p-5">
          {filteredOrders.length === 0 ? (
            <div className="rounded-[8px] border border-border-default bg-surface-page p-10 text-center">
              <p className="text-base font-semibold text-ink-primary">
                Belum ada pesanan
              </p>
              <p className="mt-1 text-sm text-ink-secondary">
                Tidak ada pesanan dengan status yang dipilih.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Kode Pesanan</TableHead>
                      <TableHead>Pembeli</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Tanggal</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrders.map((order) => (
                      <TableRow key={order.id} className="hover:bg-surface-page">
                        <TableCell className="font-semibold">
                          {order.code}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-ink-primary">
                              {order.customerName}
                            </p>
                            <p className="text-xs text-ink-secondary">
                              {order.customerEmail}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums">
                          {formatRupiah(order.total)}
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={order.status} />
                        </TableCell>
                        <TableCell className="text-ink-secondary">
                          {formatTanggal(order.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/admin/pesanan/${order.id}`}>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Detail
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-3 md:hidden">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-[8px] border border-border-default p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink-primary">
                          {order.code}
                        </p>
                        <p className="mt-0.5 text-sm text-ink-primary">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {formatTanggal(order.createdAt)}
                        </p>
                      </div>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-border-default pt-3">
                      <span className="text-base font-bold tabular-nums text-ink-primary">
                        {formatRupiah(order.total)}
                      </span>
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/pesanan/${order.id}`}>Detail</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
