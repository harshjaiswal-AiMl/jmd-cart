import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { ShopRequestsClient } from "./requests-client";

export const dynamic = "force-dynamic";

export default async function ShopRequestsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const role = session.user.role;
  const allowed: UserRole[] = [
    UserRole.SHOP,
    UserRole.GODOWN,
    UserRole.WAREHOUSE_MANAGER,
    UserRole.ADMIN,
    UserRole.SUPER_ADMIN,
  ];
  if (!allowed.includes(role)) {
    redirect("/unauthorized");
  }

  const [requests, pickTasks, products] = await Promise.all([
    prisma.shopRequest.findMany({
      include: {
        lines: {
          include: {
            product: { select: { id: true, name: true, shortCode: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.shopPickTask.findMany({
      include: {
        order: { select: { id: true, orderNumber: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.product.findMany({
      where: { active: true },
      select: { id: true, name: true, shortCode: true },
      orderBy: { name: "asc" },
      take: 500,
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#eff1f3] p-4 sm:p-6">
      <ShopRequestsClient
        initialRequests={requests}
        initialPickTasks={pickTasks}
        products={products}
        userRole={role}
      />
    </div>
  );
}
