import Link from "next/link";
import { auth } from "@/auth";
import { autoConvertService } from "@/modules/godown/auto-convert.service";
import { prisma } from "@/lib/prisma";
import { LocationType } from "@prisma/client";
import {
  ArrowRight,
  Boxes,
  ClipboardList,
  FileSpreadsheet,
  Home,
  PackageCheck,
  PackageOpen,
  PlusCircle,
  RefreshCw,
  ShoppingBag,
  Store,
  Truck,
  Warehouse,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function GodownDashboardPage() {
  const session = await auth();

  const [autoConvertSummary, godownLocation, shopLocation] = await Promise.all([
    autoConvertService.getDailyAutoConvertSummary(10),
    prisma.location.findFirst({
      where: { type: LocationType.GODOWN, active: true },
    }),
    prisma.location.findFirst({
      where: { type: LocationType.SHOP, active: true },
    }),
  ]);

  const [godownStockAgg, shopStockAgg, pendingOrdersCount, recentPurchasesCount] =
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
      prisma.purchase.count({
        where: {
          createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
      }),
    ]);

  const godownQty = godownStockAgg._sum.qty ?? 0;
  const shopQty = shopStockAgg._sum.qty ?? 0;
  const totalQty = Math.max(1, godownQty + shopQty);
  const godownPct = Math.round((godownQty / totalQty) * 100);
  const shopPct = 100 - godownPct;

  const circumference = 2 * Math.PI * 46;
  const godownArc = (godownPct / 100) * circumference;
  const shopArc = (shopPct / 100) * circumference;

  const operationsLinks = [
    {
      title: "Stock by Location",
      desc: "Live inventory & carton breakdown",
      href: "/godown/stock",
      icon: Boxes,
      tone: "bg-[#0d6efd]/10 text-[#0d6efd]",
    },
    {
      title: "Product Stock Ledger",
      desc: "Chronological In/Out audit trail",
      href: "/godown/stock/ledger",
      icon: FileSpreadsheet,
      tone: "bg-[#7928ca]/10 text-[#7928ca]",
    },
    {
      title: "Update Stock",
      desc: "Opening, physical count & bulk CSV",
      href: "/godown/stock/update",
      icon: RefreshCw,
      tone: "bg-[#02c27a]/12 text-[#02c27a]",
    },
    {
      title: "Receive Goods (GRN)",
      desc: "Supplier inward & ledger update",
      href: "/godown/purchases/new",
      icon: PackageCheck,
      tone: "bg-[#0dcaf0]/15 text-[#0aa2c0]",
    },
    {
      title: "Carton → Loose & Reverse",
      desc: "Auto-convert report & manual open",
      href: "/godown/operations",
      icon: PackageOpen,
      tone: "bg-[#ffc107]/15 text-[#b38600]",
    },
    {
      title: "Van Load Sheets & Return",
      desc: "Morning issue & evening reconciliation",
      href: "/godown/van-issues",
      icon: Truck,
      tone: "bg-[#fc185a]/12 text-[#fc185a]",
    },
  ];

  const recentEntries = autoConvertSummary.entries
    .filter((e) => !e.reversed)
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 p-6">
      {/* Breadcrumb & Action Bar */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[20px] font-semibold text-[#474747]">
            Dashboard
          </h1>
          <div className="hidden h-5 w-px bg-[#dee2e6] sm:block" />
          <div className="flex items-center gap-2 text-[13px] text-[#939aa0]">
            <Home className="h-4 w-4 text-[#0d6efd]" />
            <span>Godown Overview</span>
          </div>
          <span className="rounded-full bg-[#02c27a]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#02c27a]">
            {session?.user?.name || "Godown Staff"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/godown/stock/ledger"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dee2e6] bg-white px-3.5 text-[12px] font-semibold text-[#474747] hover:bg-[#f8f9fa]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#7928ca]" />
            <span>Product Ledger</span>
          </Link>
          <Link
            href="/godown/stock/update"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dee2e6] bg-white px-3.5 text-[12px] font-semibold text-[#474747] hover:bg-[#f8f9fa]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#0d6efd]" />
            <span>Update Stock</span>
          </Link>
          <Link
            href="/godown/purchases/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-[12px] font-semibold text-white transition-opacity hover:opacity-95"
            style={{
              background: "linear-gradient(310deg, #7928ca, #ff0080)",
            }}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>+ New GRN Receipt</span>
          </Link>
        </div>
      </div>

      {/* ROW 1: Carton Kholo Hero Card (4 cols) + 4 Sparkline KPI Cards (2 cols each) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Hero Auto-Convert Card */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#474747]">
                Carton Kholo Alert
              </h2>
              <span className="rounded-full bg-[#ffc107]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#b38600]">
                Today Live
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-[#939aa0]">
              Auto-opened cartons for online orders, van issues &amp; transfers
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-[28px] font-bold leading-none tabular-nums text-[#474747]">
                {autoConvertSummary.totalCartonsOpenedToday} Cartons
              </div>
              <p className="mt-1.5 text-[12px] font-semibold tabular-nums text-[#0d6efd]">
                +{autoConvertSummary.totalLooseGeneratedToday.toLocaleString("en-IN")} loose pieces generated
              </p>
              <div className="mt-4">
                <Link
                  href="/godown/operations"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold text-white transition-opacity hover:opacity-95"
                  style={{
                    background: "linear-gradient(310deg, #00c6fb 0%, #005bea 100%)",
                  }}
                >
                  <span>Auto-Convert &amp; Reverse</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-[#0d6efd]/8 text-[#0d6efd] sm:flex">
              <PackageOpen className="h-11 w-11" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        {/* KPI 1: Main Godown Stock */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0d6efd]/10 text-[#0d6efd]">
                <Warehouse className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#02c27a]/12 px-2 py-0.5 text-[11px] font-semibold text-[#02c27a]">
                {godownPct}%
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {godownQty.toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              Godown Stock Pcs
            </p>
            <p className="text-[12px] text-[#939aa0] tabular-nums">
              {godownStockAgg._count.productId} active SKUs
            </p>
          </div>
          <div className="mt-3 h-12 w-full">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
              <defs>
                <linearGradient id="gdBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d6efd" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#0d6efd" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,28 Q15,10 30,22 T60,12 T85,18 L100,6 L100,36 L0,36 Z"
                fill="url(#gdBlue)"
              />
              <path
                d="M0,28 Q15,10 30,22 T60,12 T85,18 L100,6"
                fill="none"
                stroke="#0d6efd"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>

        {/* KPI 2: Shop Counter Stock */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#02c27a]/12 text-[#02c27a]">
                <Store className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#02c27a]/12 px-2 py-0.5 text-[11px] font-semibold text-[#02c27a]">
                {shopPct}%
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {shopQty.toLocaleString("en-IN")}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              Shop Counter Pcs
            </p>
            <p className="text-[12px] text-[#939aa0] tabular-nums">
              {shopStockAgg._count.productId} retail SKUs
            </p>
          </div>
          <div className="mt-3 h-12 w-full">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
              <defs>
                <linearGradient id="gdGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#17ad37" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#98ec2d" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,26 Q20,30 40,15 T75,22 L100,8 L100,36 L0,36 Z"
                fill="url(#gdGreen)"
              />
              <path
                d="M0,26 Q20,30 40,15 T75,22 L100,8"
                fill="none"
                stroke="#17ad37"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>

        {/* KPI 3: Pending Online Pick Lists */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0dcaf0]/15 text-[#0aa2c0]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#ffc107]/15 px-2 py-0.5 text-[11px] font-semibold text-[#b38600]">
                Pick Queue
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {pendingOrdersCount}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              Pending Orders
            </p>
            <p className="text-[12px] text-[#939aa0]">
              Godown fulfilment
            </p>
          </div>
          <div className="mt-3 h-12 w-full">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
              <defs>
                <linearGradient id="gdCyan" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#009efd" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#2af598" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,30 Q25,8 50,18 T80,10 L100,14 L100,36 L0,36 Z"
                fill="url(#gdCyan)"
              />
              <path
                d="M0,30 Q25,8 50,18 T80,10 L100,14"
                fill="none"
                stroke="#009efd"
                strokeWidth="2"
              />
            </svg>
          </div>
        </div>

        {/* KPI 4: Today's GRN Receipts */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ffc107]/15 text-[#fd7e14]">
                <ClipboardList className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#0d6efd]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0d6efd]">
                Today
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {recentPurchasesCount}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              GRN Receipts
            </p>
            <p className="text-[12px] text-[#939aa0]">
              Purchase inward today
            </p>
          </div>
          <div className="mt-3 flex h-12 items-end justify-between gap-1.5 pt-2">
            {[40, 65, 50, 75, 60, 85, 70, 90, 60].map((h, idx) => (
              <div
                key={idx}
                className="w-full rounded-t"
                style={{
                  height: `${h}%`,
                  background: "linear-gradient(180deg, #fe6225 0%, #ffc107 100%)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ROW 2: Stock Split Donut (4 cols) + Godown Modules & Recent Conversions (8 cols) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Stock Distribution Donut */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#474747]">
              Stock Distribution
            </h2>
            <p className="text-[12px] text-[#939aa0]">
              Live balance split between Main Godown &amp; Shop Counter
            </p>

            <div className="relative my-6 flex items-center justify-center">
              <svg className="h-52 w-52 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="transparent"
                  stroke="#eff1f3"
                  strokeWidth="11"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="transparent"
                  stroke="#0d6efd"
                  strokeWidth="11"
                  strokeDasharray={`${godownArc} ${circumference}`}
                  strokeLinecap="round"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="transparent"
                  stroke="#17ad37"
                  strokeWidth="11"
                  strokeDasharray={`${shopArc} ${circumference}`}
                  strokeLinecap="round"
                  transform={`rotate(${(godownPct / 100) * 360} 60 60)`}
                />
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[24px] font-bold tabular-nums text-[#474747]">
                  {godownPct}%
                </span>
                <span className="text-[12px] font-medium text-[#939aa0]">
                  In Godown
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between rounded-lg bg-[#f8f9fa] px-3 py-2">
              <span className="flex items-center gap-2 text-[13px] font-medium text-[#474747]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0d6efd]" />
                Main Godown
              </span>
              <span className="text-[13px] font-semibold tabular-nums text-[#474747]">
                {godownQty.toLocaleString("en-IN")} pcs ({godownPct}%)
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#f8f9fa] px-3 py-2">
              <span className="flex items-center gap-2 text-[13px] font-medium text-[#474747]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#17ad37]" />
                Shop Counter
              </span>
              <span className="text-[13px] font-semibold tabular-nums text-[#474747]">
                {shopQty.toLocaleString("en-IN")} pcs ({shopPct}%)
              </span>
            </div>
          </div>
        </div>

        {/* Godown Operations Quick-Launch Grid */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-8">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-semibold text-[#474747]">
                  Godown &amp; Inventory Workflows
                </h2>
                <p className="text-[12px] text-[#939aa0]">
                  Jump directly to stock ledgers, GRN inward, carton conversion &amp; van load sheets
                </p>
              </div>
              <Link
                href="/godown/purchases"
                className="text-[12px] font-semibold text-[#0d6efd] hover:underline"
              >
                Purchase History →
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {operationsLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex flex-col justify-between rounded-xl border border-[#dee2e6] bg-[#f8f9fa] p-4 transition-colors hover:border-[#0d6efd]/40 hover:bg-white"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#939aa0] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0d6efd]" />
                    </div>
                    <div className="mt-3">
                      <h3 className="text-[14px] font-semibold text-[#474747] group-hover:text-[#0d6efd]">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-[12px] text-[#939aa0]">
                        {item.desc}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Recent Auto-Conversions Table */}
          <div className="mt-6 border-t border-[#dee2e6] pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[14px] font-semibold text-[#474747]">
                Recent Auto-Converted Cartons
              </h3>
              <Link
                href="/godown/operations#auto-convert-report"
                className="text-[12px] font-semibold text-[#0d6efd] hover:underline"
              >
                Full Report →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#dee2e6] bg-[#eff1f3] text-[11px] font-semibold uppercase tracking-wider text-[#474747]">
                    <th className="rounded-l-lg px-3 py-2">Product</th>
                    <th className="px-3 py-2">Trigger</th>
                    <th className="px-3 py-2 text-right">Cartons</th>
                    <th className="rounded-r-lg px-3 py-2 text-right">
                      Loose Added
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dee2e6] text-[13px] text-[#5b6166]">
                  {recentEntries.length > 0 ? (
                    recentEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#f8f9fa]">
                        <td className="px-3 py-2.5 font-medium text-[#474747]">
                          {entry.productName}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-full bg-[#0d6efd]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0d6efd]">
                            {entry.referenceType}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#474747]">
                          {entry.cartonsOpened}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#02c27a]">
                          +{entry.looseGenerated} pcs
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-5 text-center text-[12px] text-[#939aa0]"
                      >
                        No cartons auto-converted yet today.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
