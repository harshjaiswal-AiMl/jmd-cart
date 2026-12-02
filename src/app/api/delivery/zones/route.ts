import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { OrderStatus, UserRole } from "@prisma/client";
import { deliveryService } from "@/modules/delivery/delivery.service";
import { orderService } from "@/modules/order/order.service";
import type { OrderSummary } from "@/modules/order/order.types";

const ALLOWED_ROLES: UserRole[] = [
  UserRole.DELIVERY,
  UserRole.SALESPERSON,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
];

const PENDING_STATUSES = new Set<OrderStatus>([
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.PICKING,
  OrderStatus.PACKED,
  OrderStatus.DISPATCHED,
  OrderStatus.OUT_FOR_DELIVERY,
]);

export interface DeliveryZoneSummary {
  code: string;
  name: string;
  active: boolean;
  estimatedDeliveryHours?: number;
  pendingCount: number;
  totalCount: number;
  orders: OrderSummary[];
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = session.user.role;
  if (!ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const zoneFilter = req.nextUrl.searchParams.get("zone")?.trim().toUpperCase();
  const isAdmin = role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN;

  const [configuredZones, rawOrders] = await Promise.all([
    deliveryService.getDeliveryZones(false),
    isAdmin
      ? orderService.listAllOrders()
      : orderService.listOrdersForDelivery(session.user.id),
  ]);

  const zoneMap = new Map<string, DeliveryZoneSummary>();

  // For admins, seed all active configured zones; for delivery staff, show only zones with assigned orders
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

  let zones = Array.from(zoneMap.values()).sort(
    (a, b) => b.pendingCount - a.pendingCount || a.name.localeCompare(b.name)
  );

  if (zoneFilter) {
    zones = zones.filter((z) => z.code === zoneFilter);
  }

  return NextResponse.json({
    role,
    totalZones: zones.length,
    totalPendingOrders: zones.reduce((s, z) => s + z.pendingCount, 0),
    zones,
  });
}
