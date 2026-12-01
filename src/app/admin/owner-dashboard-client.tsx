"use client";

import { useState } from "react";
import Link from "next/link";
import { OwnerDashboardData } from "@/modules/dashboard/dashboard.types";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Home,
  Package,
  Settings,
  ShoppingBag,
  Store,
  TrendingUp,
  Truck,
  Users,
  Zap,
} from "lucide-react";

interface OwnerDashboardClientProps {
  data: OwnerDashboardData;
  userName?: string;
}

function formatInr(paise: number) {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

function formatCompactInr(paise: number) {
  const rupees = paise / 100;
  if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(2)} Cr`;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(2)} L`;
  if (rupees >= 1000) return `₹${(rupees / 1000).toFixed(1)}K`;
  return `₹${Math.round(rupees).toLocaleString("en-IN")}`;
}

const CHANNEL_COLORS = [
  { label: "POS", stroke: "#0d6efd", dot: "bg-[#0d6efd]" },
  { label: "ONLINE", stroke: "#17ad37", dot: "bg-[#17ad37]" },
  { label: "VAN", stroke: "#ff6a00", dot: "bg-[#ff6a00]" },
  { label: "WHOLESALE", stroke: "#7928ca", dot: "bg-[#7928ca]" },
];

export function OwnerDashboardClient({
  data,
  userName = "Owner",
}: OwnerDashboardClientProps) {
  const {
    metrics,
    gettingStartedSteps = [],
    channelBreakdown,
    topSellingProducts,
    criticalAlerts,
    recentActivities,
  } = data;

  const [showChecklist, setShowChecklist] = useState(false);

  const completedStepsCount = gettingStartedSteps.filter((s) => s.done).length;
  const activeOnlineOrders =
    metrics.pendingOrdersCount +
    metrics.confirmedOrdersCount +
    metrics.outForDeliveryOrdersCount;

  const totalCollectedPaise =
    metrics.todayCashCollectedPaise + metrics.todayUpiCollectedPaise;
  const collectionPct =
    metrics.todaySalesPaise > 0
      ? Math.min(
          100,
          Math.round((totalCollectedPaise / metrics.todaySalesPaise) * 100)
        )
      : 0;

  const growthPct = metrics.salesGrowthPercent ?? 0;

  const quickActionsBar = [
    { label: "+ Product", href: "/admin/catalog", primary: true },
    { label: "Import", href: "/admin/catalog/import", primary: false },
    { label: "Update Stock", href: "/godown/stock/update", primary: false },
    { label: "+ GRN", href: "/godown/purchases/new", primary: false },
    { label: "+ Party", href: "/admin/parties", primary: false },
  ];

  // Build donut segments from real channelBreakdown
  const circumference = 2 * Math.PI * 46; // ~289
  const donutSegments = (() => {
    const active = channelBreakdown.filter((c) => c.percent > 0);
    if (active.length === 0) {
      return [
        {
          channel: "NO SALES YET",
          percent: 100,
          salesPaise: 0,
          stroke: "#e9ecef",
          dot: "bg-[#dee2e6]",
          dashArray: `${circumference} ${circumference}`,
          rotation: 0,
        },
      ];
    }
    let accPercent = 0;
    return active.map((c, idx) => {
      const palette = CHANNEL_COLORS[idx % CHANNEL_COLORS.length];
      const segLen = (c.percent / 100) * circumference;
      const rot = (accPercent / 100) * 360;
      accPercent += c.percent;
      return {
        channel: c.channel,
        percent: c.percent,
        salesPaise: c.salesPaise,
        stroke: palette.stroke,
        dot: palette.dot,
        dashArray: `${segLen} ${circumference}`,
        rotation: rot,
      };
    });
  })();

  const barMax = Math.max(
    1,
    metrics.todaySalesPaise,
    metrics.todayCashCollectedPaise,
    metrics.todayUpiCollectedPaise,
    metrics.todayCreditGivenPaise,
    ...channelBreakdown.map((c) => c.salesPaise)
  );

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Top Action Bar (Maxton style) */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[20px] font-semibold text-[#474747]">
            Dashboard
          </h1>
          <div className="hidden h-5 w-px bg-[#dee2e6] sm:block" />
          <div className="flex items-center gap-2 text-[13px] text-[#939aa0]">
            <Home className="h-4 w-4 text-[#0d6efd]" />
            <span>Owner Overview</span>
          </div>
          <span className="rounded-full bg-[#0d6efd]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0d6efd]">
            As of {data.asOfDate}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quickActionsBar.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              prefetch={false}
              className={`inline-flex h-9 items-center rounded-lg px-3 text-[12px] font-semibold transition-colors ${
                action.primary
                  ? "bg-[#0d6efd] text-white hover:bg-[#0a58ca]"
                  : "border border-[#dee2e6] bg-white text-[#474747] hover:bg-[#f8f9fa]"
              }`}
            >
              {action.label}
            </Link>
          ))}
          <Link
            href="/admin/settings"
            prefetch={false}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dee2e6] bg-white px-3 text-[12px] font-semibold text-[#474747] hover:bg-[#f8f9fa]"
          >
            <Settings className="h-3.5 w-3.5 text-[#5b6166]" />
            <span>Settings</span>
          </Link>
        </div>
      </div>

      {/* ROW 1: Hero Welcome Card (4 cols) + 4 Sparkline KPI Cards (2 cols each) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Welcome / Executive Sales Card */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#474747]">
                Welcome back, {userName}
              </h2>
              <span className="rounded-full bg-[#02c27a]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#02c27a]">
                Live Control
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-[#939aa0]">
              Today&apos;s billing across Shop POS, Online &amp; Van routes
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-[28px] font-bold leading-none tabular-nums text-[#474747]">
                {formatInr(metrics.todaySalesPaise)}
              </div>
              <p className="mt-1.5 text-[12px] text-[#5b6166]">
                {metrics.todaySalesCount} invoices ·{" "}
                <span
                  className={`font-semibold ${
                    growthPct >= 0 ? "text-[#02c27a]" : "text-[#fc185a]"
                  }`}
                >
                  {growthPct >= 0 ? `+${growthPct}%` : `${growthPct}%`}
                </span>{" "}
                vs yesterday
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                <Link
                  href="/shop/pos"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold text-white transition-opacity hover:opacity-95"
                  style={{
                    background: "linear-gradient(310deg, #7928ca, #ff0080)",
                  }}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Open Shop POS</span>
                </Link>
                <Link
                  href="/admin/reports"
                  prefetch={false}
                  className="inline-flex items-center rounded-full border border-[#dee2e6] bg-[#f8f9fa] px-3.5 py-2 text-[12px] font-semibold text-[#474747] hover:bg-[#eff1f3]"
                >
                  Reports
                </Link>
              </div>
            </div>

            <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-[#7928ca]/8 text-[#7928ca] sm:flex">
              <Store className="h-11 w-11" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        {/* KPI 1: Stock Valuation */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0d6efd]/10 text-[#0d6efd]">
                <Boxes className="h-5 w-5" />
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  metrics.totalLowStockCount > 0
                    ? "bg-[#fc185a]/12 text-[#fc185a]"
                    : "bg-[#02c27a]/12 text-[#02c27a]"
                }`}
              >
                {metrics.totalLowStockCount} low
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {formatCompactInr(metrics.totalStockValuationPaise)}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              Stock Valuation
            </p>
            <p className="text-[12px] text-[#939aa0] tabular-nums">
              {metrics.totalStockUnits.toLocaleString("en-IN")} units total
            </p>
          </div>
          <div className="mt-3 h-12 w-full">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
              <defs>
                <linearGradient id="admBlue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0d6efd" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#0d6efd" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,28 Q15,10 30,22 T60,12 T85,18 L100,6 L100,36 L0,36 Z"
                fill="url(#admBlue)"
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

        {/* KPI 2: Receivables */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#02c27a]/12 text-[#02c27a]">
                <CreditCard className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#ffc107]/15 px-2 py-0.5 text-[11px] font-semibold text-[#b38600]">
                {metrics.overduePartiesCount} overdue
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {formatCompactInr(metrics.totalReceivablesPaise)}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              Party Receivables
            </p>
            <p className="text-[12px] text-[#939aa0] tabular-nums">
              {formatCompactInr(metrics.overdueReceivablesPaise)} overdue
            </p>
          </div>
          <div className="mt-3 h-12 w-full">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
              <defs>
                <linearGradient id="admGreen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#17ad37" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#98ec2d" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,26 Q20,30 40,15 T75,22 L100,8 L100,36 L0,36 Z"
                fill="url(#admGreen)"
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

        {/* KPI 3: Online Orders */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0dcaf0]/15 text-[#0aa2c0]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <span className="rounded-full bg-[#0dcaf0]/15 px-2 py-0.5 text-[11px] font-semibold text-[#0aa2c0]">
                {metrics.pendingOrdersCount} pending
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {activeOnlineOrders}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              Active Online Orders
            </p>
            <p className="text-[12px] text-[#939aa0] tabular-nums">
              {metrics.deliveredOrdersCount} delivered
            </p>
          </div>
          <div className="mt-3 h-12 w-full">
            <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
              <defs>
                <linearGradient id="admCyan" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#009efd" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#2af598" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0,30 Q25,8 50,18 T80,10 L100,14 L100,36 L0,36 Z"
                fill="url(#admCyan)"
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

        {/* KPI 4: Van Fleet */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ffc107]/15 text-[#fd7e14]">
                <Truck className="h-5 w-5" />
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  metrics.pendingCashHandoverCount > 0
                    ? "bg-[#fc185a]/12 text-[#fc185a]"
                    : "bg-[#02c27a]/12 text-[#02c27a]"
                }`}
              >
                {metrics.pendingCashHandoverCount} cash due
              </span>
            </div>
            <div className="mt-4 text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
              {metrics.activeVansCount} / {metrics.activeVansCount + metrics.closedVansCount}
            </div>
            <p className="text-[13px] font-medium text-[#5b6166]">
              Active Van Routes
            </p>
            <p className="text-[12px] text-[#939aa0] tabular-nums">
              {metrics.pendingVanReconciliationCount} to reconcile
            </p>
          </div>
          <div className="mt-3 flex h-12 items-end justify-between gap-1.5 pt-2">
            {[35, 65, 47, 35, 54, 44, 72, 60, 82].map((h, idx) => (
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

      {/* ROW 2: Channel Mix Donut (4 cols) + Collections & Channel Sales Bar Chart (8 cols) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Channel Sales Donut */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#474747]">
              Sales by Channel
            </h2>
            <p className="text-[12px] text-[#939aa0]">
              Today&apos;s revenue split across POS, Online, Van &amp; Wholesale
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
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.channel}
                    cx="60"
                    cy="60"
                    r="46"
                    fill="transparent"
                    stroke={seg.stroke}
                    strokeWidth="11"
                    strokeDasharray={seg.dashArray}
                    strokeLinecap="round"
                    transform={`rotate(${seg.rotation} 60 60)`}
                  />
                ))}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[20px] font-bold tabular-nums text-[#474747]">
                  {formatCompactInr(metrics.todaySalesPaise)}
                </span>
                <span className="text-[12px] font-medium text-[#939aa0]">
                  Today&apos;s Sales
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {channelBreakdown.map((ch, idx) => {
              const palette = CHANNEL_COLORS[idx % CHANNEL_COLORS.length];
              return (
                <div
                  key={ch.channel}
                  className="flex items-center justify-between rounded-lg bg-[#f8f9fa] px-3 py-2"
                >
                  <span className="flex items-center gap-2 text-[13px] font-medium text-[#474747]">
                    <span className={`h-2.5 w-2.5 rounded-full ${palette.dot}`} />
                    {ch.channel}
                  </span>
                  <span className="text-[13px] font-semibold tabular-nums text-[#474747]">
                    {formatInr(ch.salesPaise)} ({ch.percent}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Collections & Channel Performance Bar Chart */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-8">
          <div>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[17px] font-semibold text-[#474747]">
                  Collections &amp; Channel Breakdown
                </h2>
                <p className="text-[12px] text-[#939aa0]">
                  Live cash, UPI, credit and channel billing comparison
                </p>
              </div>
              <Link
                href="/admin/reports"
                prefetch={false}
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#0d6efd] hover:underline"
              >
                <span>Open Full Reports</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Real Data Horizontal/Vertical Comparison Bars */}
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                {
                  label: "Total Sales",
                  val: metrics.todaySalesPaise,
                  grad: "linear-gradient(180deg, #00c6fb 0%, #005bea 100%)",
                },
                {
                  label: "Cash Collected",
                  val: metrics.todayCashCollectedPaise,
                  grad: "linear-gradient(180deg, #98ec2d 0%, #17ad37 100%)",
                },
                {
                  label: "UPI Collected",
                  val: metrics.todayUpiCollectedPaise,
                  grad: "linear-gradient(180deg, #ffd200 0%, #ff6a00 100%)",
                },
                {
                  label: "Credit Given",
                  val: metrics.todayCreditGivenPaise,
                  grad: "linear-gradient(180deg, #ff0080 0%, #7928ca 100%)",
                },
              ].map((bar) => {
                const heightPct = Math.max(
                  10,
                  Math.round((bar.val / barMax) * 100)
                );
                return (
                  <div
                    key={bar.label}
                    className="flex flex-col items-center justify-end rounded-xl border border-[#dee2e6]/70 bg-[#f8f9fa] p-4"
                  >
                    <span className="mb-2 text-[13px] font-bold tabular-nums text-[#474747]">
                      {formatCompactInr(bar.val)}
                    </span>
                    <div className="flex h-36 w-10 items-end overflow-hidden rounded-lg bg-[#eff1f3]">
                      <div
                        className="w-full rounded-t-lg transition-all duration-300"
                        style={{ height: `${heightPct}%`, background: bar.grad }}
                      />
                    </div>
                    <span className="mt-2.5 text-[12px] font-medium text-[#5b6166]">
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Summary Strip (Maxton style) */}
          <div className="mt-6 flex flex-col items-start justify-around gap-4 rounded-2xl border border-[#dee2e6] p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="32" fill="none" stroke="#eff1f3" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#02c27a"
                  strokeWidth="8"
                  strokeDasharray="201"
                  strokeDashoffset={201 - (201 * collectionPct) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <p className="text-[12px] font-semibold text-[#5b6166]">
                  Cash + UPI Collected
                </p>
                <p className="text-[20px] font-bold tabular-nums text-[#474747]">
                  {formatInr(totalCollectedPaise)}
                </p>
                <p className="text-[12px] text-[#939aa0]">
                  <span className="mr-1 font-semibold text-[#02c27a]">
                    {collectionPct}%
                  </span>
                  of today&apos;s billing
                </p>
              </div>
            </div>

            <div className="hidden h-12 w-px bg-[#dee2e6] sm:block" />

            <div className="flex items-center gap-4">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="32" fill="none" stroke="#eff1f3" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#ffd200"
                  strokeWidth="8"
                  strokeDasharray="201"
                  strokeDashoffset="55"
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <p className="text-[12px] font-semibold text-[#5b6166]">
                  Pending Receivables
                </p>
                <p className="text-[20px] font-bold tabular-nums text-[#474747]">
                  {formatInr(metrics.totalReceivablesPaise)}
                </p>
                <p className="text-[12px] text-[#939aa0]">
                  <span className="mr-1 font-semibold text-[#b38600]">
                    {metrics.overduePartiesCount}
                  </span>
                  overdue party accounts
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 3: Top Products (4 cols) + Recent Activity (4 cols) + Alerts & Setup Checklist (4 cols) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Top Selling Products */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#474747]">
                Top Selling Products
              </h2>
              <Link
                href="/admin/catalog"
                prefetch={false}
                className="text-[12px] font-semibold text-[#0d6efd] hover:underline"
              >
                Catalog
              </Link>
            </div>
            <p className="text-[12px] text-[#939aa0]">
              Highest volume SKUs across today&apos;s billing
            </p>

            <div className="mt-4 space-y-2.5">
              {topSellingProducts.length > 0 ? (
                topSellingProducts.slice(0, 5).map((p) => (
                  <div
                    key={p.productId}
                    className="flex items-center justify-between rounded-xl border border-[#dee2e6]/70 bg-[#f8f9fa] p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#dee2e6] bg-white text-[#0d6efd]">
                        <Package className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-[#474747]">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-[#939aa0]">
                          {p.shortCode} · Sold: {p.qtySold}
                        </p>
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 text-[13px] font-bold tabular-nums text-[#474747]">
                      {formatInr(p.salesPaise)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="rounded-xl bg-[#f8f9fa] p-6 text-center text-[13px] text-[#939aa0]">
                  No product sales recorded yet today.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#474747]">
                Recent Activity
              </h2>
              <Link
                href="/shop/invoices"
                prefetch={false}
                className="text-[12px] font-semibold text-[#0d6efd] hover:underline"
              >
                Invoices
              </Link>
            </div>
            <p className="text-[12px] text-[#939aa0]">
              Latest invoices, payments &amp; van dispatches
            </p>

            <div className="mt-4 space-y-2.5">
              {recentActivities.length > 0 ? (
                recentActivities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between rounded-xl border border-[#dee2e6]/70 bg-[#f8f9fa] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13px] font-semibold text-[#474747]">
                          {act.title}
                        </p>
                        <span className="rounded-full bg-[#0d6efd]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0d6efd]">
                          {act.badgeText}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-[#939aa0]">
                        {act.description}
                      </p>
                    </div>
                    {act.amountPaise !== undefined && (
                      <span className="ml-2 shrink-0 text-[13px] font-bold tabular-nums text-[#474747]">
                        {formatInr(act.amountPaise)}
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <div className="rounded-xl bg-[#f8f9fa] p-6 text-center text-[13px] text-[#939aa0]">
                  No recent activity recorded yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Critical Alerts + Compact Setup Checklist */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#474747]">
                Action Center &amp; Alerts
              </h2>
              <span className="rounded-full bg-[#fc185a]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#fc185a]">
                {criticalAlerts.length} alerts
              </span>
            </div>

            <div className="space-y-2">
              {criticalAlerts.length > 0 ? (
                criticalAlerts.slice(0, 4).map((alert) => (
                  <Link
                    key={alert.id}
                    href={alert.actionHref}
                    prefetch={false}
                    className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${
                      alert.severity === "CRITICAL"
                        ? "border-[#fc185a]/30 bg-[#fc185a]/5 hover:bg-[#fc185a]/10"
                        : "border-[#ffc107]/40 bg-[#ffc107]/10 hover:bg-[#ffc107]/15"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 ${
                          alert.severity === "CRITICAL"
                            ? "text-[#fc185a]"
                            : "text-[#b38600]"
                        }`}
                      />
                      <span className="truncate text-[12px] font-medium text-[#474747]">
                        {alert.message}
                      </span>
                    </div>
                    <span className="ml-2 shrink-0 text-[11px] font-semibold text-[#0d6efd]">
                      {alert.actionLabel} →
                    </span>
                  </Link>
                ))
              ) : (
                <div className="flex items-center gap-2 rounded-xl bg-[#02c27a]/10 p-3 text-[12px] font-medium text-[#02c27a]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>All operations healthy — zero critical alerts.</span>
                </div>
              )}
            </div>

            {/* Compact Setup Checklist Toggle */}
            {gettingStartedSteps.length > 0 && (
              <div className="rounded-xl border border-[#dee2e6] bg-[#f8f9fa] p-3.5">
                <button
                  type="button"
                  onClick={() => setShowChecklist((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div>
                    <p className="text-[13px] font-semibold text-[#474747]">
                      Getting Started Checklist
                    </p>
                    <p className="text-[11px] text-[#939aa0]">
                      {completedStepsCount} / {gettingStartedSteps.length} completed
                    </p>
                  </div>
                  <span className="rounded-lg border border-[#dee2e6] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0d6efd]">
                    {showChecklist ? "Hide" : "View"}
                  </span>
                </button>

                {showChecklist && (
                  <div className="mt-3 space-y-2 border-t border-[#dee2e6] pt-3">
                    {gettingStartedSteps.map((step) => (
                      <div
                        key={step.id}
                        className="flex items-center justify-between gap-2 text-[12px]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {step.done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#02c27a]" />
                          ) : (
                            <Clock className="h-4 w-4 shrink-0 text-[#ffc107]" />
                          )}
                          <span
                            className={`truncate ${
                              step.done
                                ? "text-[#939aa0] line-through"
                                : "font-medium text-[#474747]"
                            }`}
                          >
                            {step.title}
                          </span>
                        </div>
                        <Link
                          href={step.actionHref}
                          prefetch={false}
                          className="shrink-0 font-semibold text-[#0d6efd] hover:underline"
                        >
                          {step.actionLabel}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#dee2e6] pt-3 text-center">
            <Link
              href="/van/reconciliation"
              prefetch={false}
              className="rounded-lg bg-[#f8f9fa] p-2 text-[11px] font-semibold text-[#474747] hover:bg-[#eff1f3]"
            >
              <TrendingUp className="mx-auto mb-1 h-4 w-4 text-[#0d6efd]" />
              Van Reconcile
            </Link>
            <Link
              href="/admin/parties"
              prefetch={false}
              className="rounded-lg bg-[#f8f9fa] p-2 text-[11px] font-semibold text-[#474747] hover:bg-[#eff1f3]"
            >
              <Users className="mx-auto mb-1 h-4 w-4 text-[#7928ca]" />
              Parties
            </Link>
            <Link
              href="/admin/reports"
              prefetch={false}
              className="rounded-lg bg-[#f8f9fa] p-2 text-[11px] font-semibold text-[#474747] hover:bg-[#eff1f3]"
            >
              <FileText className="mx-auto mb-1 h-4 w-4 text-[#02c27a]" />
              GST Reports
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
