import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { BillScanClient } from "./bill-scan-client";

export const dynamic = "force-dynamic";

export default async function PurchaseBillScanPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  if (!hasPermission(session.user.role, Permission.STOCK_RECEIVE)) {
    redirect("/login");
  }

  const [locations, suppliers, companies, products] = await Promise.all([
    prisma.location.findMany({
      where: { active: true, type: { in: ["GODOWN", "SHOP"] } },
      select: { id: true, name: true, type: true },
      orderBy: { name: "asc" },
    }),
    prisma.party.findMany({
      where: { active: true, type: "SUPPLIER" },
      select: { id: true, name: true, phone: true },
      orderBy: { name: "asc" },
    }),
    prisma.company.findMany({
      where: { active: true },
      select: { id: true, name: true, supplierParty: { select: { id: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        shortCode: true,
        mrpPaise: true,
        gstRateBp: true,
      },
      orderBy: { name: "asc" },
      take: 1000,
    }),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <BillScanClient
        locations={locations}
        suppliers={suppliers}
        companies={companies.map((c) => ({
          id: c.id,
          name: c.name,
          supplierPartyId: c.supplierParty?.id ?? null,
        }))}
        products={products}
      />
    </div>
  );
}
