import Link from "next/link";
import { auth } from "@/auth";
import { getDefaultDashboard } from "@/modules/auth/permissions";
import { ShieldAlert, LayoutDashboard } from "lucide-react";
import { BackButton } from "./back-button";

export const dynamic = "force-dynamic";

export default async function UnauthorizedPage() {
  const session = await auth();
  const role = session?.user?.role;
  const dashboardHref = role ? getDefaultDashboard(role) : "/login";

  return (
    <main className="min-h-screen bg-[#eff1f3] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#dee2e6] shadow-sm p-6 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto text-rose-600">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
            403 · Access Denied
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f2937]">
            Permission Required
          </h1>
          <p className="text-xs sm:text-sm text-[#5b6166] leading-relaxed">
            You do not have permission to open this page. Contact your administrator if you need access to this module.
          </p>
        </div>

        {role && (
          <div className="rounded-xl bg-[#f8f9fa] border border-[#dee2e6] px-4 py-2.5 text-xs text-[#474747]">
            Signed in as{" "}
            <strong className="text-[#1f2937]">
              {session?.user?.name || "Staff"}
            </strong>{" "}
            · Role:{" "}
            <span className="font-mono font-bold text-[#005bea]">{role}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
          <BackButton />
          <Link
            href={dashboardHref}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#005bea] hover:bg-blue-700 text-xs sm:text-sm font-bold text-white transition"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>{role ? "Go to Dashboard" : "Go to Login"}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
