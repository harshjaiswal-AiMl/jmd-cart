import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { OrderStatus, UserRole } from "@prisma/client";
import { deliveryService } from "@/modules/delivery/delivery.service";
import { orderService } from "@/modules/order/order.service";
import type { DeliveryZoneSummary } from "@/app/api/delivery/zones/route";
import { DeliveryZonesClient } from "./zones-client";

export const dynamic = "force-dynamic";

const PENDING_STATUSES = new Set<OrderStatus>([
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.PICKING,
  OrderStatus.PACKED,
  OrderStatus.DISPATCHED,
  OrderStatus.OUT_FOR_DELIVERY,
]);

export default async function DeliveryZonesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const role = session.user.role;
  if (
    role !== UserRole.DELIVERY &&
    role !== UserRole.SALESPERSON &&
    role !== UserRole.ADMIN &&
    role !== UserRole.SUPER_ADMIN
  ) {
    redirect("/login");
  }

  const isAdmin = role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN;

  const [configuredZones, rawOrders] = await Promise.all([
    deliveryService.getDeliveryZones(false),
    isAdmin
      ? orderService.listAllOrders()
      : orderService.listOrdersForDelivery(session.user.id),
  ]);

  const zoneMap = new Map<string, DeliveryZoneSummary>();

  if (isAdmin) {
    for (const z of configuredZones) {
      const code = z.code.toUpperCase();
      zoneMap.set(code, {
        code,
        name: z.name,
        active: z.active,
        estimatedDeliveryHours: z.estimatedDeliveryHours,
        pendingCount: 0,
        totalCount: 0,
        orders: [],
      });
    }
  }

  for (const order of rawOrders) {
    const code = (order.deliveryZoneCode || "UNASSIGNED").toUpperCase();
    const configured = configuredZones.find((z) => z.code.toUpperCase() === code);
    if (!zoneMap.has(code)) {
      zoneMap.set(code, {
        code,
        name: order.deliveryZoneName || configured?.name || code,
        active: configured?.active ?? true,
        estimatedDeliveryHours: configured?.estimatedDeliveryHours,
        pendingCount: 0,
        totalCount: 0,
        orders: [],
      });
    }
    const entry = zoneMap.get(code)!;
    entry.totalCount += 1;
    if (PENDING_STATUSES.has(order.status)) {
      entry.pendingCount += 1;
    }
    entry.orders.push(order);
  }

  const initialZones = Array.from(zoneMap.values()).sort(
    (a, b) => b.pendingCount - a.pendingCount || a.name.localeCompare(b.name)
  );

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
      <DeliveryZonesClient initialZones={initialZones} userRole={role} />
    </div>
  );
}
