import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { OrderStatus } from "@prisma/client";
import { OrderPackingClient } from "./packing-client";

export const dynamic = "force-dynamic";

export default async function OrderPackingPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  if (!hasPermission(session.user.role, Permission.DISPATCH_MANAGE)) {
    redirect("/unauthorized");
  }

  const orders = await prisma.order.findMany({
    where: {
      status: {
        in: [
          OrderStatus.PENDING,
          OrderStatus.CONFIRMED,
          OrderStatus.PROCESSING,
          OrderStatus.PICKING,
          OrderStatus.PACKED,
          OrderStatus.DISPATCHED,
        ],
      },
    },
    include: {
      user: { select: { name: true, phone: true } },
      items: {
        include: {
          product: { select: { id: true, name: true, shortCode: true } },
        },
      },
      packages: { orderBy: { boxNumber: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  return (
    <div className="min-h-screen bg-[#eff1f3] p-4 sm:p-6">
      <OrderPackingClient
        initialOrders={orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          customerName: o.user?.name || "Customer",
          deliveryAddress: o.deliveryAddress,
          items: o.items.map((it) => ({
            productId: it.productId,
            productName: it.product.name,
            qty: it.qty,
          })),
          packages: o.packages.map((p) => ({
            id: p.id,
            boxNumber: p.boxNumber,
            weightKg: p.weightKg,
            notes: p.notes,
            items: Array.isArray(p.items)
              ? (p.items as Array<{ productId: string; productName: string; qty: number }>)
              : [],
          })),
        }))}
      />
    </div>
  );
}
