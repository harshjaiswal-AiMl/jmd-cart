import { auth } from "@/auth";
import { autoConvertService } from "@/modules/godown/auto-convert.service";
import { prisma } from "@/lib/prisma";
import { LocationType } from "@prisma/client";
import { ManagementDashboardClient } from "@/components/management/management-dashboard-client";

export const dynamic = "force-dynamic";

function formatShortTime(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function ManagementPortalPage() {
  const session = await auth();
  const user = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
      }
    : null;

  const [autoConvertSummary, godownLocation, shopLocation] = await Promise.all([
    autoConvertService.getDailyAutoConvertSummary(10),
    prisma.location.findFirst({ where: { type: LocationType.GODOWN, active: true } }),
    prisma.location.findFirst({ where: { type: LocationType.SHOP, active: true } }),
  ]);

  const [godownStockAgg, shopStockAgg, pendingOrdersCount, recentOrdersRaw] =
    await Promise.all([
      godownLocation
        ? prisma.stockBalance.aggregate({
            where: { locationId: godownLocation.id, qty: { gt: 0 } },
            _sum: { qty: true },
            _count: { productId: true },
          })
        : Promise.resolve({ _sum: { qty: 0 }, _count: { productId: 0 } }),
      shopLocation
        ? prisma.stockBalance.aggregate({
            where: { locationId: shopLocation.id, qty: { gt: 0 } },
            _sum: { qty: true },
            _count: { productId: true },
          })
        : Promise.resolve({ _sum: { qty: 0 }, _count: { productId: 0 } }),
      prisma.order.count({
        where: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] } },
      }),
      prisma.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          channel: true,
          totalPaise: true,
          createdAt: true,
          user: { select: { name: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);

  const todayLabel = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return (
    <ManagementDashboardClient
      user={user}
      todayLabel={`Today (${todayLabel})`}
      autoConvert={{
        totalCartonsOpenedToday: autoConvertSummary.totalCartonsOpenedToday,
        totalLooseGeneratedToday: autoConvertSummary.totalLooseGeneratedToday,
        recentConversions: autoConvertSummary.entries
          .filter((e) => !e.reversed)
          .slice(0, 6)
          .map((e) => ({
            id: e.id,
            productName: e.productName,
            cartonsOpened: e.cartonsOpened,
            looseAdded: e.looseGenerated,
            source: e.referenceType,
            timeLabel: formatShortTime(new Date(e.createdAt)),
          })),
      }}
      godownStock={{
        qty: godownStockAgg._sum.qty ?? 0,
        skuCount: godownStockAgg._count.productId ?? 0,
      }}
      shopStock={{
        qty: shopStockAgg._sum.qty ?? 0,
        skuCount: shopStockAgg._count.productId ?? 0,
      }}
      pendingOrdersCount={pendingOrdersCount}
      recentOrders={recentOrdersRaw.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.user?.name || "Customer",
        channel: `${o.channel} · ${o._count.items} items`,
        itemCount: o._count.items,
        totalAmount: Math.round(o.totalPaise / 100),
        status: o.status,
        createdAtLabel: formatShortTime(new Date(o.createdAt)),
      }))}
    />
  );
}
