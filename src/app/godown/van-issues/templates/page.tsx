import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permission } from "@/modules/auth/permissions";
import { VanTemplatesClient } from "./templates-client";

export const dynamic = "force-dynamic";

export default async function VanTemplatesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  if (!hasPermission(session.user.role, Permission.VAN_ISSUE_LOAD)) {
    redirect("/unauthorized");
  }

  const [templates, vans, salespeople, products] = await Promise.all([
    prisma.vanLoadingTemplate.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.location.findMany({
      where: { active: true, type: "VAN" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { active: true, role: "SALESPERSON" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { active: true },
      select: { id: true, name: true, shortCode: true },
      orderBy: { name: "asc" },
      take: 400,
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#eff1f3] p-4 sm:p-6">
      <VanTemplatesClient
        initialTemplates={templates.map((t) => ({
          id: t.id,
          vanId: t.vanId,
          name: t.name,
          lines: Array.isArray(t.lines)
            ? (t.lines as Array<{ productId: string; productName?: string; qty: number }>)
            : [],
          updatedAt: t.updatedAt.toISOString(),
        }))}
        vans={vans}
        salespeople={salespeople}
        products={products}
      />
    </div>
  );
}
