"use client";

import React, { useMemo, useState } from "react";
import type {
  DailySalesReport,
  DayBookReport,
  DayEndCashReport,
  Gstr1Report,
  LowStockReport,
  PartyAgeingReport,
  StockValuationReport,
} from "@/modules/reports/reports.types";
import {
  BarChart3,
  PieChart,
  TrendingUp,
  Wallet,
  ShieldAlert,
  Boxes,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

interface AccountsOverviewGraphsProps {
  salesData: DailySalesReport;
  cashData: DayEndCashReport;
  stockData: StockValuationReport;
  lowStockData: LowStockReport;
  ageingData: PartyAgeingReport;
  gstr1Data: Gstr1Report;
  dayBookData: DayBookReport;
  onSelectTab?: (
    tab:
      | "sales"
      | "cash"
      | "stock"
      | "lowstock"
      | "ageing"
      | "gst"
      | "daybook"
      | "tally"
  ) => void;
}

const fmtCurrency = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;

const fmtCompact = (paise: number) => {
  const rs = paise / 100;
  if (Math.abs(rs) >= 10000000) return `₹${(rs / 10000000).toFixed(2)} Cr`;
  if (Math.abs(rs) >= 100000) return `₹${(rs / 100000).toFixed(2)} L`;
  if (Math.abs(rs) >= 1000) return `₹${(rs / 1000).toFixed(1)}K`;
  return `₹${Math.round(rs).toLocaleString("en-IN")}`;
};

const MODE_COLORS: Record<string, { stroke: string; dot: string; label: string }> = {
  CASH: { stroke: "#17ad37", dot: "bg-[#17ad37]", label: "Cash" },
  UPI: { stroke: "#005bea", dot: "bg-[#005bea]", label: "UPI / QR" },
  CREDIT: { stroke: "#ff0080", dot: "bg-[#ff0080]", label: "Credit" },
  CARD: { stroke: "#7928ca", dot: "bg-[#7928ca]", label: "Card" },
  BANK_TRANSFER: { stroke: "#f7971e", dot: "bg-[#f7971e]", label: "Bank / NEFT" },
};

export function AccountsOverviewGraphs({
  salesData,
  cashData,
  stockData,
  lowStockData,
  ageingData,
  gstr1Data,
  dayBookData,
  onSelectTab,
}: AccountsOverviewGraphsProps) {
  const [rightChartMode, setRightChartMode] = useState<"products" | "gst">(
    salesData.topProducts.length > 0 ? "products" : "gst"
  );

  // 1. Payment Mode Donut Segments
  const paymentDonut = useMemo(() => {
    const total = salesData.paymentsByMode.reduce(
      (s, p) => s + Math.max(0, p.amountPaise),
      0
    );
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const segments = salesData.paymentsByMode
      .filter((p) => p.amountPaise > 0)
      .map((p) => {
        const pct = total > 0 ? p.amountPaise / total : 0;
        const dash = pct * circumference;
        const seg = {
          mode: p.mode,
          amountPaise: p.amountPaise,
          count: p.count,
          pct: Math.round(pct * 100),
          dash,
          offset,
          color: MODE_COLORS[p.mode] || {
            stroke: "#64748b",
            dot: "bg-slate-500",
            label: p.mode,
          },
        };
        offset += dash;
        return seg;
      });

    return { total, radius, circumference, segments };
  }, [salesData.paymentsByMode]);

  // 2. Ageing Buckets Bar Data
  const ageingBuckets = useMemo(() => {
    const s = ageingData.summary;
    const raw = [
      {
        label: "0–15d",
        value: s.totalBucket0_15Paise,
        gradient: "from-[#17ad37] to-[#98ec2d]",
        text: "text-emerald-700",
      },
      {
        label: "16–30d",
        value: s.totalBucket16_30Paise,
        gradient: "from-[#005bea] to-[#00c6fb]",
        text: "text-blue-700",
      },
      {
        label: "31–60d",
        value: s.totalBucket31_60Paise,
        gradient: "from-[#f7971e] to-[#ffd200]",
        text: "text-amber-700",
      },
      {
        label: "60+d",
        value: s.totalBucket60PlusPaise,
        gradient: "from-[#7928ca] to-[#ff0080]",
        text: "text-rose-700",
      },
    ];
    const maxVal = Math.max(1, ...raw.map((b) => b.value));
    return raw.map((b) => ({
      ...b,
      pctHeight: Math.max(b.value > 0 ? 12 : 4, Math.round((b.value / maxVal) * 100)),
    }));
  }, [ageingData.summary]);

  // 3. Stock by Location Distribution
  const locationStock = useMemo(() => {
    const map = new Map<string, { id: string; name: string; units: number }>();
    for (const loc of stockData.locationsList) {
      map.set(loc.id, { id: loc.id, name: loc.name, units: 0 });
    }
    for (const item of stockData.items) {
      for (const [locId, qty] of Object.entries(item.locations)) {
        const entry = map.get(locId);
        if (entry) entry.units += Math.max(0, qty);
      }
    }
    const list = Array.from(map.values()).sort((a, b) => b.units - a.units);
    const total = Math.max(1, list.reduce((s, l) => s + l.units, 0));
    return list.slice(0, 5).map((l) => ({
      ...l,
      pct: Math.round((l.units / total) * 100),
    }));
  }, [stockData]);

  // 4. Day Book Voucher Breakdown
  const dayBookFlow = useMemo(() => {
    const totalFlow = Math.max(
      1,
      dayBookData.totalDebitPaise + dayBookData.totalCreditPaise
    );
    const debitPct = Math.round((dayBookData.totalDebitPaise / totalFlow) * 100);
    const creditPct = 100 - debitPct;

    const byType = new Map<string, { count: number; amountPaise: number }>();
    for (const e of dayBookData.entries) {
      const cur = byType.get(e.voucherType) || { count: 0, amountPaise: 0 };
      cur.count += 1;
      cur.amountPaise += Math.max(e.debitPaise, e.creditPaise);
      byType.set(e.voucherType, cur);
    }

    return {
      debitPct,
      creditPct,
      types: Array.from(byType.entries()).map(([type, v]) => ({ type, ...v })),
    };
  }, [dayBookData]);

  const healthyStockPct = useMemo(() => {
    if (stockData.totalProducts <= 0) return 100;
    const healthy = Math.max(
      0,
      stockData.totalProducts - lowStockData.totalLowStockCount
    );
    return Math.round((healthy / stockData.totalProducts) * 100);
  }, [stockData.totalProducts, lowStockData.totalLowStockCount]);

  return (
    <div className="space-y-5">
      {/* Row 1: 4 Maxton Executive KPI + Sparkline Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Daily Sales */}
        <button
          type="button"
          onClick={() => onSelectTab?.("sales")}
          className="text-left bg-white rounded-2xl border border-[#dee2e6] p-5 shadow-xs hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {salesData.invoiceCount} Bills
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-extrabold text-[#1f2937] tabular-nums tracking-tight">
              {fmtCurrency(salesData.netSalesPaise)}
            </p>
            <p className="text-sm font-semibold text-[#5b6166] mt-0.5">
              Daily Net Sales
            </p>
          </div>
          {/* Mini Area Sparkline */}
          <div className="mt-3 h-10 w-full">
            <svg viewBox="0 0 200 40" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="acctSalesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#17ad37" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#17ad37" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path
                d="M0,32 C30,28 50,18 80,22 C110,26 135,10 165,14 C180,16 190,8 200,6 L200,40 L0,40 Z"
                fill="url(#acctSalesGrad)"
              />
              <path
                d="M0,32 C30,28 50,18 80,22 C110,26 135,10 165,14 C180,16 190,8 200,6"
                fill="none"
                stroke="#17ad37"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <p className="text-xs text-[#6c757d] mt-1">
            Cash drawer: <span className="font-bold text-[#1f2937]">{fmtCurrency(cashData.totalCashPaise)}</span>
          </p>
        </button>

        {/* Card 2: Receivables & Overdue */}
        <button
          type="button"
          onClick={() => onSelectTab?.("ageing")}
          className="text-left bg-white rounded-2xl border border-[#dee2e6] p-5 shadow-xs hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Wallet className="w-5 h-5" />
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                ageingData.summary.overdueCount > 0
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              {ageingData.summary.overdueCount} Overdue
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-extrabold text-[#1f2937] tabular-nums tracking-tight">
              {fmtCompact(ageingData.summary.totalReceivablesPaise)}
            </p>
            <p className="text-sm font-semibold text-[#5b6166] mt-0.5">
              Total Party Receivables
            </p>
          </div>
          <div className="mt-3 h-10 w-full">
            <svg viewBox="0 0 200 40" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="acctRecvGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f7971e" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#f7971e" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path
                d="M0,28 C35,30 60,12 95,18 C130,24 155,8 200,15 L200,40 L0,40 Z"
                fill="url(#acctRecvGrad)"
              />
              <path
                d="M0,28 C35,30 60,12 95,18 C130,24 155,8 200,15"
                fill="none"
                stroke="#f7971e"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <p className="text-xs text-[#6c757d] mt-1">
            {ageingData.summary.partiesWithOutstanding} active credit parties
          </p>
        </button>

        {/* Card 3: Stock Valuation & Health */}
        <button
          type="button"
          onClick={() => onSelectTab?.("stock")}
          className="text-left bg-white rounded-2xl border border-[#dee2e6] p-5 shadow-xs hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Boxes className="w-5 h-5" />
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
                lowStockData.totalLowStockCount > 0
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {lowStockData.totalLowStockCount} Low SKU
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-extrabold text-[#1f2937] tabular-nums tracking-tight">
              {fmtCompact(stockData.totalValuationPaise)}
            </p>
            <p className="text-sm font-semibold text-[#5b6166] mt-0.5">
              Stock Valuation ({stockData.totalProducts} SKUs)
            </p>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 h-2.5 rounded-full bg-[#eff1f3] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#005bea] to-[#00c6fb]"
                style={{ width: `${healthyStockPct}%` }}
              />
            </div>
            <span className="text-xs font-bold text-[#1f2937] tabular-nums">
              {healthyStockPct}% Healthy
            </span>
          </div>
          <p className="text-xs text-[#6c757d] mt-3">
            {stockData.totalUnits.toLocaleString("en-IN")} units ({stockData.totalCartons.toLocaleString("en-IN")} ctns)
          </p>
        </button>

        {/* Card 4: GSTR-1 Outward Supplies */}
        <button
          type="button"
          onClick={() => onSelectTab?.("gst")}
          className="text-left bg-white rounded-2xl border border-[#dee2e6] p-5 shadow-xs hover:shadow-md transition group"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-fuchsia-50 border border-fuchsia-200 flex items-center justify-center text-fuchsia-600">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200">
              {gstr1Data.periodMonth}
            </span>
          </div>
          <div className="mt-4">
            <p className="text-2xl font-extrabold text-[#1f2937] tabular-nums tracking-tight">
              {fmtCurrency(gstr1Data.totalInvoiceValuePaise)}
            </p>
            <p className="text-sm font-semibold text-[#5b6166] mt-0.5">
              GSTR-1 Monthly Turnover
            </p>
          </div>
          {/* Mini Bar Sparkline */}
          <div className="mt-3 h-10 flex items-end gap-1.5 px-1">
            {[38, 52, 44, 68, 58, 82, 74, 96].map((h, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t-md bg-gradient-to-t from-[#7928ca] to-[#ff0080] opacity-85"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
          <p className="text-xs text-[#6c757d] mt-1">
            Total GST: <span className="font-bold text-[#1f2937]">{fmtCurrency(gstr1Data.totalTaxPaise)}</span> ({gstr1Data.totalInvoicesCount} inv)
          </p>
        </button>
      </div>

      {/* Row 2: 3 Maxton Core Analytical Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Graph 1: Payment Mode Split Donut */}
        <div className="bg-white rounded-2xl border border-[#dee2e6] p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1f2937] flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[#005bea]" />
                Sales by Payment Mode
              </h3>
              <p className="text-xs text-[#6c757d] mt-0.5">
                Collection mix for {salesData.date}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab?.("sales")}
              className="text-xs font-bold text-[#005bea] hover:underline"
            >
              Details →
            </button>
          </div>

          <div className="flex items-center justify-center my-2">
            <div className="relative w-44 h-44">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={paymentDonut.radius}
                  fill="none"
                  stroke="#eff1f3"
                  strokeWidth="16"
                />
                {paymentDonut.segments.map((seg) => (
                  <circle
                    key={seg.mode}
                    cx="70"
                    cy="70"
                    r={paymentDonut.radius}
                    fill="none"
                    stroke={seg.color.stroke}
                    strokeWidth="16"
                    strokeDasharray={`${seg.dash} ${paymentDonut.circumference}`}
                    strokeDashoffset={-seg.offset}
                    strokeLinecap="round"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                <span className="text-lg font-extrabold text-[#1f2937] tabular-nums">
                  {fmtCompact(paymentDonut.total)}
                </span>
                <span className="text-[11px] font-semibold text-[#6c757d]">
                  Collected
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 mt-3 pt-3 border-t border-[#eff1f3]">
            {paymentDonut.segments.length === 0 ? (
              <p className="text-xs text-center text-[#6c757d] py-1">
                No payments recorded on {salesData.date}
              </p>
            ) : (
              paymentDonut.segments.map((seg) => (
                <div
                  key={seg.mode}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 font-semibold text-[#474747]">
                    <span className={`w-2.5 h-2.5 rounded-full ${seg.color.dot}`} />
                    <span>{seg.color.label}</span>
                    <span className="text-[#939aa0]">({seg.count})</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-bold text-[#1f2937]">
                      {fmtCurrency(seg.amountPaise)}
                    </span>
                    <span className="text-[#6c757d] w-8 text-right">
                      {seg.pct}%
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Graph 2: Receivables Ageing Buckets Bar Chart */}
        <div className="bg-white rounded-2xl border border-[#dee2e6] p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1f2937] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#7928ca]" />
                Receivables Ageing Buckets
              </h3>
              <p className="text-xs text-[#6c757d] mt-0.5">
                Outstanding credit exposure by age
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab?.("ageing")}
              className="text-xs font-bold text-[#005bea] hover:underline"
            >
              Party Ledger →
            </button>
          </div>

          <div className="flex items-end justify-between gap-4 h-48 pt-6 pb-2 px-2">
            {ageingBuckets.map((b) => (
              <div
                key={b.label}
                className="flex-1 flex flex-col items-center h-full justify-end gap-2"
              >
                <span className={`text-[11px] font-bold tabular-nums ${b.text}`}>
                  {fmtCompact(b.value)}
                </span>
                <div className="w-full max-w-[44px] h-32 bg-[#eff1f3] rounded-xl flex items-end overflow-hidden p-1">
                  <div
                    className={`w-full rounded-lg bg-gradient-to-t ${b.gradient} transition-all duration-500`}
                    style={{ height: `${b.pctHeight}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-[#474747]">
                  {b.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-[#eff1f3] flex items-center justify-between text-xs">
            <span className="text-[#6c757d]">
              Overdue Amount:{" "}
              <strong className="text-rose-700 tabular-nums">
                {fmtCurrency(ageingData.summary.overdueTotalPaise)}
              </strong>
            </span>
            <span className="text-[#6c757d]">
              Over Limit:{" "}
              <strong className="text-amber-700 tabular-nums">
                {ageingData.summary.overLimitCount} parties
              </strong>
            </span>
          </div>
        </div>

        {/* Graph 3: Top Products OR GSTR-1 Rate Breakdown */}
        <div className="bg-white rounded-2xl border border-[#dee2e6] p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1f2937]">
                {rightChartMode === "products"
                  ? "Top Selling SKUs"
                  : "GST Rate-Wise Turnover"}
              </h3>
              <p className="text-xs text-[#6c757d] mt-0.5">
                {rightChartMode === "products"
                  ? `Highest revenue items (${salesData.date})`
                  : `Tax slab split (${gstr1Data.periodMonth})`}
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-[#eff1f3] p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setRightChartMode("products")}
                className={`px-2.5 py-1 rounded-lg transition ${
                  rightChartMode === "products"
                    ? "bg-white text-[#1f2937] shadow-xs"
                    : "text-[#6c757d] hover:text-[#1f2937]"
                }`}
              >
                SKUs
              </button>
              <button
                type="button"
                onClick={() => setRightChartMode("gst")}
                className={`px-2.5 py-1 rounded-lg transition ${
                  rightChartMode === "gst"
                    ? "bg-white text-[#1f2937] shadow-xs"
                    : "text-[#6c757d] hover:text-[#1f2937]"
                }`}
              >
                GST
              </button>
            </div>
          </div>

          <div className="space-y-3.5 flex-1">
            {rightChartMode === "products" ? (
              salesData.topProducts.length === 0 ? (
                <div className="h-44 flex flex-col items-center justify-center text-center text-xs text-[#6c757d]">
                  <p>No product sales recorded for {salesData.date}.</p>
                  <button
                    type="button"
                    onClick={() => setRightChartMode("gst")}
                    className="mt-2 text-[#005bea] font-bold hover:underline"
                  >
                    View Monthly GST Slabs →
                  </button>
                </div>
              ) : (
                salesData.topProducts.slice(0, 5).map((p, idx) => {
                  const maxP = Math.max(
                    1,
                    salesData.topProducts[0]?.totalPaise || 1
                  );
                  const w = Math.max(10, Math.round((p.totalPaise / maxP) * 100));
                  return (
                    <div key={p.productId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1f2937] truncate max-w-[180px]">
                          {idx + 1}. {p.name}
                        </span>
                        <span className="font-bold text-[#1f2937] tabular-nums">
                          {fmtCurrency(p.totalPaise)}{" "}
                          <span className="text-[#6c757d] font-normal">
                            ({p.qty})
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#eff1f3] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#005bea] to-[#00c6fb]"
                          style={{ width: `${w}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )
            ) : gstr1Data.rateBreakdown.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-[#6c757d]">
                No GST invoices recorded in {gstr1Data.periodMonth}.
              </div>
            ) : (
              gstr1Data.rateBreakdown.map((rb) => {
                const maxTaxable = Math.max(
                  1,
                  ...gstr1Data.rateBreakdown.map((r) => r.taxablePaise)
                );
                const w = Math.max(
                  12,
                  Math.round((rb.taxablePaise / maxTaxable) * 100)
                );
                return (
                  <div key={rb.gstRateBp} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1f2937]">
                        {(rb.gstRateBp / 100).toFixed(0)}% GST Slab{" "}
                        <span className="text-[#6c757d] font-normal">
                          ({rb.invoiceCount} inv)
                        </span>
                      </span>
                      <span className="font-bold text-[#1f2937] tabular-nums">
                        {fmtCurrency(rb.taxablePaise)}{" "}
                        <span className="text-emerald-700 font-semibold">
                          (+{fmtCurrency(rb.totalTaxPaise)})
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#eff1f3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7928ca] to-[#ff0080]"
                        style={{ width: `${w}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-[#eff1f3] flex items-center justify-between text-xs text-[#6c757d]">
            <span>CGST: {fmtCurrency(gstr1Data.totalCgstPaise)}</span>
            <span>SGST: {fmtCurrency(gstr1Data.totalSgstPaise)}</span>
            <span>IGST: {fmtCurrency(gstr1Data.totalIgstPaise)}</span>
          </div>
        </div>
      </div>

      {/* Row 3: 2 Operational Flow Cards (Stock by Location & Day Book Debit/Credit) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Location Stock Distribution */}
        <div className="bg-white rounded-2xl border border-[#dee2e6] p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1f2937]">
                Inventory Distribution by Location
              </h3>
              <p className="text-xs text-[#6c757d]">
                Unit share across Godowns & Shop counters
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab?.("stock")}
              className="text-xs font-bold text-[#005bea] hover:underline"
            >
              Stock Sheet →
            </button>
          </div>
          <div className="space-y-3">
            {locationStock.length === 0 ? (
              <p className="text-xs text-[#6c757d]">No location stock data.</p>
            ) : (
              locationStock.map((loc) => (
                <div key={loc.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1f2937]">
                      {loc.name}
                    </span>
                    <span className="font-bold text-[#1f2937] tabular-nums">
                      {loc.units.toLocaleString("en-IN")} units ({loc.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#eff1f3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#17ad37] to-[#98ec2d]"
                      style={{ width: `${Math.max(4, loc.pct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Day Book Debit vs Credit Flow */}
        <div className="bg-white rounded-2xl border border-[#dee2e6] p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1f2937]">
                Day Book Cash & Voucher Flow
              </h3>
              <p className="text-xs text-[#6c757d]">
                Debit vs Credit movement for {dayBookData.date} ({dayBookData.entriesCount} entries)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab?.("daybook")}
              className="text-xs font-bold text-[#005bea] hover:underline"
            >
              Open Day Book →
            </button>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <ArrowUpRight className="w-4 h-4" />
                  Total Debit (Inward/Dr)
                </div>
                <p className="text-lg font-extrabold text-emerald-900 tabular-nums mt-1">
                  {fmtCurrency(dayBookData.totalDebitPaise)}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
                  <ArrowDownRight className="w-4 h-4" />
                  Total Credit (Outward/Cr)
                </div>
                <p className="text-lg font-extrabold text-blue-900 tabular-nums mt-1">
                  {fmtCurrency(dayBookData.totalCreditPaise)}
                </p>
              </div>
            </div>

            {/* Split Ratio Bar */}
            <div>
              <div className="h-3 w-full rounded-full bg-[#eff1f3] overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-[#17ad37] to-[#98ec2d]"
                  style={{ width: `${dayBookFlow.debitPct}%` }}
                />
                <div
                  className="h-full bg-gradient-to-r from-[#005bea] to-[#00c6fb]"
                  style={{ width: `${dayBookFlow.creditPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-[#6c757d] mt-1.5">
                <span>Debit {dayBookFlow.debitPct}%</span>
                <span>Credit {dayBookFlow.creditPct}%</span>
              </div>
            </div>

            {dayBookFlow.types.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {dayBookFlow.types.map((t) => (
                  <span
                    key={t.type}
                    className="px-2.5 py-1 rounded-lg bg-[#eff1f3] text-[#1f2937] text-xs font-semibold tabular-nums"
                  >
                    {t.type}: {t.count} ({fmtCompact(t.amountPaise)})
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
