"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { OwnerDashboardData } from "@/modules/dashboard/dashboard.types";
import {
  Boxes,
  CheckCircle2,
  Clock,
  FileText,
  Package,
  Search,
  ShoppingBag,
  Store,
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
  { stroke: "#0d6efd", dot: "bg-[#0d6efd]" },
  { stroke: "#17ad37", dot: "bg-[#17ad37]" },
  { stroke: "#ff6a00", dot: "bg-[#ff6a00]" },
  { stroke: "#7928ca", dot: "bg-[#7928ca]" },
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
    recentActivities,
  } = data;

  const [activitySearch, setActivitySearch] = useState("");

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

  const circumference = 2 * Math.PI * 46;
  const donutSegments = (() => {
    const active = channelBreakdown.filter((c) => c.percent > 0);
    if (active.length === 0) {
      return [
        {
          channel: "NO SALES",
          percent: 100,
          stroke: "#e9ecef",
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
        stroke: palette.stroke,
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
    metrics.todayCreditGivenPaise
  );

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    if (!q) return recentActivities.slice(0, 6);
    return recentActivities
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.badgeText.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [recentActivities, activitySearch]);

  const operationsStats = [
    {
      title: "Shop POS",
      value: `${metrics.todaySalesCount} bills`,
      meta: "Counter",
      metaColor: "text-[#02c27a]",
      href: "/shop/pos",
      icon: Store,
      grad: "linear-gradient(310deg, #7928ca, #ff0080)",
    },
    {
      title: "Online Orders",
      value: `${metrics.pendingOrdersCount} pending`,
      meta: `${activeOnlineOrders} active`,
      metaColor: "text-[#0d6efd]",
      href: "/admin/orders",
      icon: ShoppingBag,
      grad: "linear-gradient(310deg, #17ad37, #98ec2d)",
    },
    {
      title: "Van Reconcile",
      value: `${metrics.pendingVanReconciliationCount} vans`,
      meta: `${metrics.pendingCashHandoverCount} cash due`,
      metaColor: "text-[#fc185a]",
      href: "/van/reconciliation",
      icon: Truck,
      grad: "linear-gradient(310deg, #00c6fb 0%, #005bea 100%)",
    },
    {
      title: "Party Ledgers",
      value: formatCompactInr(metrics.totalReceivablesPaise),
      meta: `${metrics.overduePartiesCount} overdue`,
      metaColor: "text-[#b38600]",
      href: "/admin/parties",
      icon: Users,
      grad: "linear-gradient(310deg, #f7971e, #ffd200)",
    },
    {
      title: "Godown Stock",
      value: `${metrics.totalStockUnits.toLocaleString("en-IN")} pcs`,
      meta: `${metrics.totalLowStockCount} low`,
      metaColor: "text-[#02c27a]",
      href: "/godown/stock",
      icon: Boxes,
      grad: "linear-gradient(310deg, #ee0979, #ff6a00)",
    },
    {
      title: "Reports Hub",
      value: "GST & Tally",
      meta: "Live",
      metaColor: "text-[#7928ca]",
      href: "/admin/reports",
      icon: FileText,
      grad: "linear-gradient(to right, #6a11cb 0%, #2575fc 100%)",
    },
  ];

  const cashPct =
    metrics.todaySalesPaise > 0
      ? Math.min(100, Math.round((metrics.todayCashCollectedPaise / metrics.todaySalesPaise) * 100))
      : 0;
  const upiPct =
    metrics.todaySalesPaise > 0
      ? Math.min(100, Math.round((metrics.todayUpiCollectedPaise / metrics.todaySalesPaise) * 100))
      : 0;
  const creditPct =
    metrics.todaySalesPaise > 0
      ? Math.min(100, Math.round((metrics.todayCreditGivenPaise / metrics.todaySalesPaise) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* SECTION 1: Maxton Analysis 8+4 Split (Image 1) */}
      <div className="grid grid-cols-12 gap-6">
        {/* LEFT 8 COLUMNS */}
        <div className="col-span-12 space-y-6 xl:col-span-8">
          {/* Welcome Back Hero Card */}
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#dee2e6] bg-white p-6 sm:flex-row sm:items-center">
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0d6efd]/10 text-[20px] font-bold text-[#0d6efd] ring-2 ring-[#0d6efd]/20">
                  {userName.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <p className="text-[14px] text-[#5b6166]">Welcome back</p>
                  <h1 className="text-[24px] font-bold leading-tight text-[#474747]">
                    {userName}!
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-8">
                <div>
                  <div className="text-[26px] font-bold leading-tight tabular-nums text-[#474747]">
                    {formatInr(metrics.todaySalesPaise)}
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#5b6166]">
                    Today&apos;s Sales
                  </p>
                  <div
                    className="mt-2 h-1.5 w-24 rounded-full"
                    style={{
                      background: "linear-gradient(90deg, #17ad37, #98ec2d)",
                    }}
                  />
                </div>

                <div className="hidden h-12 w-px bg-[#dee2e6] sm:block" />

                <div>
                  <div className="text-[26px] font-bold leading-tight tabular-nums text-[#474747]">
                    {growthPct >= 0 ? `+${growthPct}%` : `${growthPct}%`}
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#5b6166]">
                    Growth Rate
                  </p>
                  <div
                    className="mt-2 h-1.5 w-24 rounded-full"
                    style={{
                      background: "linear-gradient(90deg, #ee0979, #ff6a00)",
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <div className="flex h-24 w-36 items-center justify-center rounded-2xl bg-[#f8f9fa] border border-[#dee2e6]/70">
                <Store className="h-12 w-12 text-[#0d6efd]" strokeWidth={1.5} />
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/shop/pos"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-95"
                  style={{
                    background: "linear-gradient(310deg, #7928ca, #ff0080)",
                  }}
                >
                  <Zap className="h-4 w-4" />
                  <span>Open Shop POS</span>
                </Link>
                <Link
                  href="/admin/catalog"
                  prefetch={false}
                  className="inline-flex items-center rounded-full border border-[#dee2e6] bg-white px-4 py-2 text-[13px] font-semibold text-[#474747] hover:bg-[#f8f9fa]"
                >
                  + Product
                </Link>
              </div>
            </div>
          </div>

          {/* Sub-row: Collections Bar Chart (6) + Sales by Channel Donut (6) */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Monthly / Today's Collections Bar Chart */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6">
              <div>
                <h2 className="text-[18px] font-semibold text-[#474747]">
                  Billing &amp; Collections
                </h2>
                <div className="mt-6 flex items-end justify-around gap-4 px-2">
                  {[
                    { label: "Sales", val: metrics.todaySalesPaise },
                    { label: "Cash", val: metrics.todayCashCollectedPaise },
                    { label: "UPI", val: metrics.todayUpiCollectedPaise },
                    { label: "Credit", val: metrics.todayCreditGivenPaise },
                  ].map((b) => {
                    const hPct = Math.max(12, Math.round((b.val / barMax) * 100));
                    return (
                      <div key={b.label} className="flex flex-1 flex-col items-center">
                        <span className="mb-1.5 text-[12px] font-semibold tabular-nums text-[#5b6166]">
                          {formatCompactInr(b.val)}
                        </span>
                        <div className="flex h-44 w-8 items-end overflow-hidden rounded-t-lg bg-[#eff1f3]">
                          <div
                            className="w-full rounded-t-lg"
                            style={{
                              height: `${hPct}%`,
                              background: "linear-gradient(180deg, #00c6fb 0%, #005bea 100%)",
                            }}
                          />
                        </div>
                        <span className="mt-2 text-[12px] text-[#939aa0]">
                          {b.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5">
                <p className="text-[13px] text-[#5b6166]">
                  Today&apos;s collection ratio across all channels
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-[28px] font-bold tabular-nums text-[#0d6efd]">
                    {collectionPct}%
                  </span>
                  <span className="text-[13px] font-semibold text-[#02c27a]">
                    {formatInr(totalCollectedPaise)} collected
                  </span>
                </div>
              </div>
            </div>

            {/* Sales by Channel Donut */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6">
              <div>
                <h2 className="text-[18px] font-semibold text-[#474747]">
                  Sales by Channel
                </h2>
                <div className="relative my-5 flex items-center justify-center">
                  <svg className="h-52 w-52 -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="transparent"
                      stroke="#eff1f3"
                      strokeWidth="10"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.channel}
                        cx="60"
                        cy="60"
                        r="46"
                        fill="transparent"
                        stroke={seg.stroke}
                        strokeWidth="10"
                        strokeDasharray={seg.dashArray}
                        strokeLinecap="round"
                        transform={`rotate(${seg.rotation} 60 60)`}
                      />
                    ))}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[24px] font-bold tabular-nums text-[#474747]">
                      {formatCompactInr(metrics.todaySalesPaise)}
                    </span>
                    <span className="text-[13px] text-[#939aa0]">
                      Total Sales
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {channelBreakdown.map((ch, idx) => {
                  const palette = CHANNEL_COLORS[idx % CHANNEL_COLORS.length];
                  return (
                    <div
                      key={ch.channel}
                      className="flex items-center justify-between text-[14px]"
                    >
                      <span className="flex items-center gap-2 text-[#5b6166]">
                        <span className={`h-2.5 w-2.5 rounded-full ${palette.dot}`} />
                        {ch.channel}
                      </span>
                      <span className="font-semibold tabular-nums text-[#474747]">
                        {ch.percent}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLUMNS: 2x2 KPI Grid + Wide Receivables Card */}
        <div className="col-span-12 space-y-6 xl:col-span-4">
          <div className="grid grid-cols-2 gap-6">
            {/* KPI 1: Collection Gauge */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5">
              <div>
                <div className="text-[22px] font-bold tabular-nums text-[#474747]">
                  {formatCompactInr(totalCollectedPaise)}
                </div>
                <p className="text-[13px] text-[#5b6166]">Cash + UPI</p>
              </div>
              <div className="relative my-3 flex items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                  <defs>
                    <linearGradient id="smGauge" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#ff0080" />
                      <stop offset="100%" stopColor="#ffd200" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#eff1f3" strokeWidth="9" />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="url(#smGauge)"
                    strokeWidth="9"
                    strokeDasharray="238.7"
                    strokeDashoffset={238.7 - (238.7 * collectionPct) / 100}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-[16px] font-bold tabular-nums text-[#474747]">
                  {collectionPct}%
                </span>
              </div>
              <p className="text-center text-[12px] text-[#939aa0]">
                of today&apos;s billing
              </p>
            </div>

            {/* KPI 2: Total Stock Units */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5">
              <div>
                <div className="text-[22px] font-bold tabular-nums text-[#474747]">
                  {metrics.totalStockUnits.toLocaleString("en-IN")}
                </div>
                <p className="text-[13px] text-[#5b6166]">Stock Units</p>
              </div>
              <div className="my-3 h-16 w-full">
                <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                  <defs>
                    <linearGradient id="smGreen" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#17ad37" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#98ec2d" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M0,32 Q20,12 40,24 T75,14 L100,8 L100,40 L0,40 Z" fill="url(#smGreen)" />
                  <path d="M0,32 Q20,12 40,24 T75,14 L100,8" fill="none" stroke="#17ad37" strokeWidth="2.5" />
                </svg>
              </div>
              <p className="text-[12px] text-[#939aa0]">
                <span className="font-semibold text-[#02c27a]">{metrics.totalLowStockCount}</span> low stock SKUs
              </p>
            </div>

            {/* KPI 3: Online Orders */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5">
              <div>
                <div className="text-[22px] font-bold tabular-nums text-[#474747]">
                  {activeOnlineOrders}
                </div>
                <p className="text-[13px] text-[#5b6166]">Online Orders</p>
              </div>
              <div className="my-3 flex h-16 items-end justify-between gap-1.5">
                {[30, 45, 38, 60, 52, 75, 88].map((h, i) => (
                  <div
                    key={i}
                    className="w-full rounded-t"
                    style={{
                      height: `${h}%`,
                      background: "linear-gradient(180deg, #ff0080 0%, #7928ca 100%)",
                    }}
                  />
                ))}
              </div>
              <p className="text-[12px] text-[#939aa0]">
                <span className="font-semibold text-[#02c27a]">{metrics.pendingOrdersCount}</span> pending pick
              </p>
            </div>

            {/* KPI 4: Active Vans */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5">
              <div>
                <div className="text-[22px] font-bold tabular-nums text-[#474747]">
                  {metrics.activeVansCount} Vans
                </div>
                <p className="text-[13px] text-[#5b6166]">Active Fleet</p>
              </div>
              <div className="my-3 h-16 w-full">
                <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 40">
                  <polyline
                    fill="none"
                    stroke="#7928ca"
                    strokeWidth="2"
                    points="5,30 25,16 45,25 65,10 85,22 95,8"
                  />
                  {[
                    [5, 30],
                    [25, 16],
                    [45, 25],
                    [65, 10],
                    [85, 22],
                    [95, 8],
                  ].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r="3" fill="#ff0080" />
                  ))}
                </svg>
              </div>
              <p className="text-[12px] text-[#939aa0]">
                {metrics.pendingCashHandoverCount} cash handovers due
              </p>
            </div>
          </div>

          {/* Wide Bottom Card: Party Receivables */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-[26px] font-bold tabular-nums text-[#474747]">
                  {formatCompactInr(metrics.totalReceivablesPaise)}
                </span>
                <span className="rounded-full bg-[#fc185a]/12 px-2.5 py-0.5 text-[12px] font-semibold text-[#fc185a]">
                  {metrics.overduePartiesCount} overdue
                </span>
              </div>
              <p className="mt-0.5 text-[14px] text-[#5b6166]">
                Total Party Receivables
              </p>
            </div>

            <div className="mt-4 h-24 w-full">
              <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 200 60">
                <defs>
                  <linearGradient id="smAmber" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f7971e" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#ffd200" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,50 Q25,38 50,42 T100,28 T150,18 T200,32 L200,60 L0,60 Z"
                  fill="url(#smAmber)"
                />
                <path
                  d="M0,50 Q25,38 50,42 T100,28 T150,18 T200,32"
                  fill="none"
                  stroke="#f7971e"
                  strokeWidth="2.5"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: 3-Column Operations & Stats Row (Image 2) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Col 1: Operations Stats (like Campaign Stats) */}
        <div className="col-span-12 rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-4">
          <h2 className="mb-4 text-[18px] font-semibold text-[#474747]">
            Operations Hub
          </h2>
          <div className="divide-y divide-[#dee2e6]/70">
            {operationsStats.map((op) => {
              const Icon = op.icon;
              return (
                <Link
                  key={op.title}
                  href={op.href}
                  prefetch={false}
                  className="flex items-center justify-between py-3 transition-colors hover:bg-[#f8f9fa] rounded-lg px-1"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ background: op.grad }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[14px] font-medium text-[#474747]">
                      {op.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[13px]">
                    <span className="font-semibold tabular-nums text-[#474747]">
                      {op.value}
                    </span>
                    <span className={`font-semibold ${op.metaColor}`}>
                      {op.meta}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Col 2: Stock Valuation & Payment Mix (like Visitors Growth) */}
        <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-4">
          <div>
            <div className="h-28 w-full">
              <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 220 80">
                <defs>
                  <linearGradient id="valGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#98ec2d" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#17ad37" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,65 L35,45 L70,58 L110,30 L145,48 L180,15 L220,52 L220,80 L0,80 Z"
                  fill="url(#valGreen)"
                />
                <polyline
                  fill="none"
                  stroke="#98ec2d"
                  strokeWidth="2.5"
                  points="0,65 35,45 70,58 110,30 145,48 180,15 220,52"
                />
              </svg>
            </div>

            <div className="mt-4">
              <div className="text-[30px] font-bold leading-tight tabular-nums text-[#474747]">
                {formatCompactInr(metrics.totalStockValuationPaise)}
              </div>
              <p className="text-[14px] text-[#5b6166]">
                Total Stock Valuation
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {[
              {
                label: "Cash Collected",
                val: formatInr(metrics.todayCashCollectedPaise),
                pct: cashPct,
                grad: "linear-gradient(90deg, #7928ca, #ff0080)",
              },
              {
                label: "UPI Collected",
                val: formatInr(metrics.todayUpiCollectedPaise),
                pct: upiPct,
                grad: "linear-gradient(90deg, #f7971e, #ffd200)",
              },
              {
                label: "Credit Given",
                val: formatInr(metrics.todayCreditGivenPaise),
                pct: creditPct,
                grad: "linear-gradient(90deg, #00c6fb, #005bea)",
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#5b6166]">{row.label}</span>
                  <span className="font-semibold tabular-nums text-[#474747]">
                    {row.val}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#eff1f3]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(4, row.pct)}%`, background: row.grad }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Col 3: Setup Checklist & Readiness (like Social Leads) */}
        <div className="col-span-12 rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-semibold text-[#474747]">
              Setup Checklist
            </h2>
            <span className="rounded-full bg-[#0d6efd]/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#0d6efd]">
              {gettingStartedSteps.filter((s) => s.done).length} /{" "}
              {gettingStartedSteps.length}
            </span>
          </div>

          <div className="space-y-3">
            {gettingStartedSteps.map((step) => (
              <Link
                key={step.id}
                href={step.actionHref}
                prefetch={false}
                className="flex items-center justify-between rounded-xl p-2 transition-colors hover:bg-[#f8f9fa]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      step.done
                        ? "bg-[#02c27a]/12 text-[#02c27a]"
                        : "bg-[#ffc107]/15 text-[#b38600]"
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                  </div>
                  <span className="truncate text-[14px] font-medium text-[#474747]">
                    {step.title}
                  </span>
                </div>
                <span
                  className={`ml-2 shrink-0 text-[12px] font-semibold ${
                    step.done ? "text-[#02c27a]" : "text-[#0d6efd]"
                  }`}
                >
                  {step.done ? "Done" : step.actionLabel}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 3: Top Selling Products (4 cols) + Recent Activity Table (8 cols) */}
      <div className="grid grid-cols-12 gap-6">
        {/* Top Selling Products */}
        <div className="col-span-12 rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-semibold text-[#474747]">
              Top Products
            </h2>
            <Link
              href="/admin/catalog"
              prefetch={false}
              className="text-[13px] font-semibold text-[#0d6efd] hover:underline"
            >
              View All
            </Link>
          </div>
          <div className="space-y-3.5">
            {topSellingProducts.length > 0 ? (
              topSellingProducts.slice(0, 5).map((p) => (
                <div
                  key={p.productId}
                  className="flex items-center justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0d6efd]/10 text-[#0d6efd]">
                      <Package className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-[#474747]">
                        {p.name}
                      </p>
                      <p className="text-[12px] text-[#939aa0]">
                        {p.shortCode} · {p.qtySold} sold
                      </p>
                    </div>
                  </div>
                  <span className="ml-2 shrink-0 text-[14px] font-semibold tabular-nums text-[#474747]">
                    {formatInr(p.salesPaise)}
                  </span>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-[13px] text-[#939aa0]">
                No product sales recorded yet today.
              </p>
            )}
          </div>
        </div>

        {/* Recent Activity & Orders Table */}
        <div className="col-span-12 rounded-2xl border border-[#dee2e6] bg-white p-6 lg:col-span-8">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-[18px] font-semibold text-[#474747]">
              Recent Activity &amp; Orders
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#939aa0]" />
              <input
                type="text"
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
                placeholder="Search activity..."
                className="h-9 w-full rounded-lg border border-[#dee2e6] bg-[#f8f9fa] pl-9 pr-3 text-[13px] text-[#474747] placeholder:text-[#939aa0] focus:border-[#0d6efd] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#dee2e6] text-[13px] font-semibold text-[#474747]">
                  <th className="pb-3 pr-4">Activity</th>
                  <th className="pb-3 pr-4">Details</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dee2e6]/70 text-[14px] text-[#5b6166]">
                {filteredActivities.length > 0 ? (
                  filteredActivities.map((act) => (
                    <tr key={act.id} className="hover:bg-[#f8f9fa]">
                      <td className="py-3.5 pr-4 font-semibold text-[#474747]">
                        {act.title}
                      </td>
                      <td className="py-3.5 pr-4 text-[13px] text-[#939aa0]">
                        {act.description}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span className="inline-flex rounded-full bg-[#02c27a]/12 px-2.5 py-0.5 text-[12px] font-medium text-[#02c27a]">
                          {act.badgeText}
                        </span>
                      </td>
                      <td className="py-3.5 text-right font-semibold tabular-nums text-[#474747]">
                        {act.amountPaise !== undefined
                          ? formatInr(act.amountPaise)
                          : "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-[13px] text-[#939aa0]"
                    >
                      No matching activity found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
