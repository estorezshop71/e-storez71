import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/types";

interface OrderStatusBadgeProps {
  status: OrderStatus;
}

const STATUS_VARIANT_MAP: Record<
  OrderStatus,
  "warning" | "success" | "default" | "neutral"
> = {
  menunggu_pembayaran: "warning",
  dibayar: "success",
  dikirim: "default",
  selesai: "success",
  dibatalkan: "neutral",
};

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  return (
    <Badge variant={STATUS_VARIANT_MAP[status]}>
      {ORDER_STATUS_LABEL[status]}
    </Badge>
  );
}
