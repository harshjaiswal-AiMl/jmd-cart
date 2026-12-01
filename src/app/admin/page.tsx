import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { dashboardService } from "@/modules/dashboard/dashboard.service";
import { OwnerDashboardClient } from "./owner-dashboard-client";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userRole = session.user.role as UserRole;
  const dashboardData = await dashboardService.getOwnerDashboardData(userRole);

  return (
    <div className="mx-auto max-w-[1600px] p-6">
      <OwnerDashboardClient
        data={dashboardData}
        userName={session.user.name || "Owner"}
      />
    </div>
  );
}
