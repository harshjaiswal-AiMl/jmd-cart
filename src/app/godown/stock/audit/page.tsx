import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { StockAuditClient } from "./audit-client";

export const dynamic = "force-dynamic";

export default async function StockAuditPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  if (!hasPermission(session.user.role, Permission.STOCK_AUDIT)) {
    redirect("/unauthorized");
  }

  const [audits, locations, products, balances] = await Promise.all([
    prisma.stockAudit.findMany({
      include: {
        location: { select: { id: true, name: true, type: true } },
        lines: {
          include: {
            product: {
              select: { id: true, name: true, shortCode: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.location.findMany({
      where: { active: true, type: { in: ["GODOWN", "SHOP"] } },
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { active: true },
      select: { id: true, name: true, shortCode: true },
      orderBy: { name: "asc" },
      take: 500,
    }),
    prisma.stockBalance.findMany({
      select: { productId: true, locationId: true, qty: true },
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#eff1f3] p-4 sm:p-6">
      <StockAuditClient
        initialAudits={audits}
        locations={locations}
        products={products}
        balances={balances}
      />
    </div>
  );
}
