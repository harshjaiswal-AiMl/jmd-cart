"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

export type ManagementOrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  channel: string;
  itemCount: number;
  totalAmount: number;
  status: string;
  createdAtLabel: string;
};

export type ManagementDashboardProps = {
  user: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
  autoConvert: {
    totalCartonsOpenedToday: number;
    totalLooseGeneratedToday: number;
    recentConversions: Array<{
      id: string;
      productName: string;
      cartonsOpened: number;
      looseAdded: number;
      source: string;
      timeLabel: string;
    }>;
  };
  godownStock: {
    qty: number;
    skuCount: number;
  };
  shopStock: {
    qty: number;
    skuCount: number;
  };
  pendingOrdersCount: number;
  recentOrders: ManagementOrderRow[];
  todayLabel: string;
};

type NavItem = {
  label: string;
  href: string;
  icon: string;
};

type NavGroup = {
  section: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    section: "OPERATIONS",
    items: [
      { label: "Operations Overview", href: "/management", icon: "dashboard" },
      { label: "Main Godown & Warehouse", href: "/godown", icon: "warehouse" },
      {
        label: "Carton Kholo → Loose Convert",
        href: "/godown/operations",
        icon: "inventory_2",
      },
      {
        label: "Online Orders & Pick Lists",
        href: "/admin/orders",
        icon: "fact_check",
      },
      {
        label: "Van Issue & Return",
        href: "/godown/van-issues",
        icon: "local_shipping",
      },
    ],
  },
  {
    section: "CHANNELS & POS",
    items: [
      {
        label: "Marketing / Van Sales PWA",
        href: "/van",
        icon: "point_of_sale",
      },
      { label: "Shop Walk-In POS", href: "/shop/pos", icon: "storefront" },
      { label: "Delivery Staff App", href: "/delivery", icon: "two_wheeler" },
    ],
  },
  {
    section: "ACCOUNTS & ADMIN",
    items: [
      { label: "Owner & Admin Dashboard", href: "/admin", icon: "shield_person" },
      {
        label: "GST, Daybook & Tally Reports",
        href: "/admin/reports",
        icon: "receipt_long",
      },
      { label: "View Public Store", href: "/", icon: "open_in_new" },
    ],
  },
];

const MOVEMENT_MONTHS = [
  { month: "Jan", inward: 110, outward: 130 },
  { month: "Feb", inward: 95, outward: 115 },
  { month: "Mar", inward: 130, outward: 140 },
  { month: "Apr", inward: 80, outward: 100 },
  { month: "May", inward: 120, outward: 145 },
  { month: "Jun", inward: 140, outward: 152 },
  { month: "Jul", inward: 125, outward: 135 },
  { month: "Aug", inward: 150, outward: 160 },
  { month: "Sep", inward: 160, outward: 168 },
];

export function ManagementDashboardClient({
  user,
  autoConvert,
  godownStock,
  shopStock,
  pendingOrdersCount,
  recentOrders,
  todayLabel,
}: ManagementDashboardProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [ledgerTab, setLedgerTab] = useState<
    "ALL" | "CARTON" | "B2B" | "VAN"
  >("ALL");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const isExpanded = !sidebarCollapsed || sidebarHovered;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const allNavItems = useMemo(() => NAV_GROUPS.flatMap((g) => g.items), []);

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allNavItems.slice(0, 6);
    return allNavItems.filter((item) =>
      item.label.toLowerCase().includes(q)
    );
  }, [allNavItems, searchQuery]);

  const ledgerRows = useMemo(() => {
    const convRows: ManagementOrderRow[] = autoConvert.recentConversions.map(
      (c) => ({
        id: `conv-${c.id}`,
        orderNumber: `CVT-${c.id.slice(-4).toUpperCase()}`,
        customerName: c.productName,
        channel: c.source,
        itemCount: c.looseAdded,
        totalAmount: c.cartonsOpened,
        status: "Auto-Conv",
        createdAtLabel: c.timeLabel,
      })
    );

    if (ledgerTab === "CARTON") return convRows;
    if (ledgerTab === "B2B") {
      return recentOrders.filter((o) => o.channel.includes("ONLINE"));
    }
    if (ledgerTab === "VAN") {
      return recentOrders.filter((o) => o.channel.includes("VAN"));
    }
    return [...convRows.slice(0, 2), ...recentOrders].slice(0, 5);
  }, [autoConvert.recentConversions, ledgerTab, recentOrders]);

  const shiftQuotaPct = Math.min(
    100,
    Math.round((autoConvert.totalCartonsOpenedToday / 200) * 100)
  );
  const sealedCartonsEst = Math.max(0, Math.round(godownStock.qty / 24));
  const currentMonthShort = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <div
      className="min-h-screen bg-[#eff1f3] text-[#161c21] antialiased"
      style={{ fontFamily: "'Noto Sans', system-ui, sans-serif" }}
    >
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 xl:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Fixed Sidebar (260px / 70px) */}
      <aside
        onMouseEnter={() => sidebarCollapsed && setSidebarHovered(true)}
        onMouseLeave={() => setSidebarHovered(false)}
        className={`fixed left-0 top-0 z-50 flex h-screen select-none flex-col justify-between border-r border-[#c2c6d8]/50 bg-white transition-all duration-300 ease-out ${
          isExpanded ? "w-[260px]" : "w-[70px]"
        } ${
          mobileMenuOpen
            ? "translate-x-0"
            : "-translate-x-full xl:translate-x-0"
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Sidebar Header (70px) */}
          <div className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#c2c6d8]/40 px-6">
            <Link
              href="/management"
              className="flex min-w-0 items-center gap-2.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/jmd-cart-logo.png"
                alt="JMD Cart Management Logo"
                className="h-8 w-8 shrink-0 object-contain"
              />
              {isExpanded && (
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-[16px] font-semibold leading-tight text-[#161c21]">
                    JMD Cart
                  </span>
                  <span className="truncate text-[10px] font-semibold tracking-tight text-[#595f64]">
                    management.jmdcart.com
                  </span>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1 text-[#595f64] hover:bg-[#e2e9ef] xl:hidden"
              aria-label="Close sidebar"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Scrollable Nav Tree */}
          <div className="flex-1 overflow-y-auto px-2 py-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.section} className="mb-6">
                {isExpanded && (
                  <div className="px-2 pb-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#595f64]">
                      {group.section}
                    </p>
                  </div>
                )}
                <nav className="flex flex-col gap-1">
                  {group.items.map((item) => {
                    const isActive = item.href === "/management";
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        title={!isExpanded ? item.label : undefined}
                        className={`flex items-center gap-2.5 px-2.5 py-2 transition-colors ${
                          isActive
                            ? "rounded-r-lg border-l-4 border-[#0057cd] bg-[#dae2ff] font-semibold text-[#0057cd]"
                            : "rounded-lg text-[#424655] hover:bg-[#e2e9ef] hover:text-[#161c21]"
                        }`}
                      >
                        <span className="material-symbols-outlined shrink-0 text-[20px]">
                          {item.icon}
                        </span>
                        {isExpanded && (
                          <span className="truncate text-[14px] font-medium">
                            {item.label}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar Bottom Status */}
        <div className="shrink-0 border-t border-[#c2c6d8]/40 bg-white p-2">
          <div className="flex items-center justify-between rounded-lg bg-[#eef4fb] px-2.5 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
              {isExpanded && (
                <span className="truncate text-[10px] font-semibold text-[#424655]">
                  System Online - v2.4.8
                </span>
              )}
            </div>
            {isExpanded && (
              <Link
                href="/admin/reports"
                className="rounded p-1 text-[#0057cd] transition-colors hover:text-[#0d6efd]"
                title="Quick Help"
              >
                <span className="material-symbols-outlined text-[18px]">
                  help
                </span>
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Layout Container */}
      <div
        className={`transition-all duration-300 ease-out ${
          sidebarCollapsed ? "xl:pl-[70px]" : "xl:pl-[260px]"
        }`}
      >
        {/* Top Fixed Header (70px) */}
        <header
          className={`fixed top-0 right-0 left-0 z-40 flex h-[70px] items-center justify-between border-b border-[#c2c6d8]/50 bg-white px-6 transition-all duration-300 ease-out ${
            sidebarCollapsed ? "xl:left-[70px]" : "xl:left-[260px]"
          }`}
        >
          <div className="flex max-w-xl flex-1 items-center gap-4">
            <button
              aria-label="Toggle menu"
              type="button"
              onClick={() => {
                if (window.innerWidth < 1200) {
                  setMobileMenuOpen((v) => !v);
                } else {
                  setSidebarCollapsed((v) => !v);
                }
              }}
              className="shrink-0 rounded-lg p-1 text-[#424655] transition-colors hover:bg-[#e8eff5] hover:text-[#161c21]"
            >
              <span className="material-symbols-outlined text-[24px]">menu</span>
            </button>

            <div ref={searchBoxRef} className="relative w-full max-w-md">
              <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-[#727787]">
                search
              </span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search orders, SKUs, cartons, vans..."
                className="w-full rounded-lg border border-[#c2c6d8]/60 bg-[#f5faff] py-2 pl-9 pr-14 text-[12px] text-[#161c21] placeholder:text-[#727787] focus:border-[#0057cd] focus:outline-none"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-[#c2c6d8]/50 bg-[#dbe0e6] px-1.5 py-0.5 text-[10px] font-semibold text-[#5d6368] sm:inline-block">
                ⌘K
              </kbd>

              {searchOpen && (
                <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-2xl border border-[#c2c6d8]/70 bg-white shadow-lg">
                  <div className="border-b border-[#c2c6d8]/40 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#595f64]">
                    Quick Portals
                  </div>
                  <div className="max-h-72 divide-y divide-[#eef4fb] overflow-y-auto">
                    {filteredSearchItems.length > 0 ? (
                      filteredSearchItems.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-[13px] text-[#161c21] transition-colors hover:bg-[#eef4fb]"
                        >
                          <span className="material-symbols-outlined text-[18px] text-[#0057cd]">
                            {item.icon}
                          </span>
                          <span className="font-medium">{item.label}</span>
                          <span className="material-symbols-outlined ml-auto text-[16px] text-[#727787]">
                            chevron_right
                          </span>
                        </Link>
                      ))
                    ) : (
                      <div className="px-4 py-4 text-center text-[12px] text-[#595f64]">
                        No matching portal found
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/management"
              aria-label="Quick Apps"
              className="rounded-lg p-2 text-[#424655] transition-colors hover:bg-[#e8eff5] hover:text-[#161c21]"
            >
              <span className="material-symbols-outlined text-[22px]">apps</span>
            </Link>

            <Link
              href="/admin/orders"
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-[#424655] transition-colors hover:bg-[#e8eff5] hover:text-[#161c21]"
            >
              <span className="material-symbols-outlined text-[22px]">
                notifications
              </span>
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#ba1a1a] px-1 text-[10px] font-semibold leading-none text-white">
                {pendingOrdersCount > 99 ? "99+" : pendingOrdersCount}
              </span>
            </Link>

            <div className="mx-1 hidden h-6 w-[1px] bg-[#c2c6d8]/60 sm:block" />

            <Link
              href="/godown"
              className="hidden items-center gap-1.5 rounded-full border border-[#c2c6d8]/50 bg-[#eef4fb] px-3 py-1.5 text-[12px] font-medium text-[#424655] transition-colors hover:bg-[#e8eff5] md:flex"
            >
              <span className="material-symbols-outlined text-[18px] text-[#0057cd]">
                warehouse
              </span>
              <span>All Warehouses</span>
              <span className="material-symbols-outlined text-[16px]">
                expand_more
              </span>
            </Link>

            <div className="mx-1 hidden h-6 w-[1px] bg-[#c2c6d8]/60 sm:block" />

            {user ? (
              <div className="flex items-center gap-2.5 pl-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dae2ff] text-[12px] font-bold text-[#0057cd] ring-1 ring-[#c2c6d8]">
                  {(user.name ?? "ST")
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="hidden flex-col text-left md:flex">
                  <span className="text-[13px] font-semibold leading-tight text-[#161c21]">
                    {user.name ?? "Staff Lead"}
                  </span>
                  <span className="text-[10px] leading-tight text-[#595f64]">
                    {user.role ?? "Operations Lead"}
                  </span>
                </div>
                <Link
                  href="/logout"
                  title="Logout"
                  className="rounded-lg p-1.5 text-[#595f64] transition-colors hover:bg-[#e8eff5] hover:text-[#ba1a1a]"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    logout
                  </span>
                </Link>
              </div>
            ) : (
              <Link
                href="/login?callbackUrl=/management"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0057cd] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#0d6efd]"
              >
                <span className="material-symbols-outlined text-[16px]">
                  login
                </span>
                <span>Staff Login</span>
              </Link>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="relative min-h-screen bg-[#eff1f3] pt-[70px] pb-12">
          <div className="flex w-full flex-col gap-6 p-6">
            {/* Breadcrumb & Top Bar */}
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#595f64]">
                    Console
                  </span>
                  <span className="text-[10px] text-[#c2c6d8]">/</span>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#595f64]">
                    Inventory Logistics
                  </span>
                  <span className="text-[10px] text-[#c2c6d8]">/</span>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#0057cd]">
                    Live Matrix
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.015em] text-[#161c21]">
                    Operations &amp; Inventory Overview
                  </h1>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 shadow-sm">
                    <span className="h-2 w-2 animate-ping rounded-full bg-[#0057cd]" />
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#0057cd]">
                      Real-Time Godown Sync
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 shadow-sm">
                  <span className="material-symbols-outlined text-[18px] text-[#595f64]">
                    calendar_today
                  </span>
                  <span className="text-[12px] font-medium text-[#161c21]">
                    {todayLabel}
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-[#727787]">
                    arrow_drop_down
                  </span>
                </div>

                <Link
                  href="/admin/reports"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-[12px] font-medium text-[#424655] shadow-sm transition-colors hover:bg-[#e2e9ef]"
                >
                  <span className="material-symbols-outlined text-[18px] text-[#7f30d0]">
                    receipt_long
                  </span>
                  <span>Tally XML Export</span>
                </Link>

                <Link
                  href="/godown/operations"
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#994eeb] via-[#7f30d0] to-[#0d6efd] px-4 py-2 text-[12px] font-semibold text-white shadow-md transition-opacity hover:opacity-95"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    add_circle
                  </span>
                  <span>+ New Carton Inward / Convert</span>
                </Link>
              </div>
            </div>

            {/* ROW 1: Hero Auto-Converted + 4 KPI Cards */}
            <div className="grid grid-cols-12 gap-6">
              {/* Hero Auto-Converted Cartons Card (4 Cols) */}
              <div className="relative col-span-12 flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-6 shadow-sm xl:col-span-4">
                <div className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 rounded-full bg-gradient-to-br from-[#7f30d0]/10 to-transparent" />
                <div>
                  <div className="flex items-center justify-between pb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[20px] text-[#7f30d0]">
                        sync_alt
                      </span>
                      <span className="text-[16px] font-semibold text-[#161c21]">
                        Carton Kholo Engine
                      </span>
                    </div>
                    <span className="rounded-full bg-[#efdbff] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#2b0052]">
                      Shift 01
                    </span>
                  </div>
                  <p className="mt-1 text-[12px] text-[#595f64]">
                    High-velocity loose conversion buffer status across central channels
                  </p>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-[32px] font-bold leading-none tracking-tight tabular-nums text-[#161c21]">
                      {autoConvert.totalCartonsOpenedToday}
                    </span>
                    <span className="text-[14px] font-medium text-[#595f64]">
                      Cartons auto-converted
                    </span>
                    <span className="ml-auto text-[14px] font-semibold tabular-nums text-[#0057cd]">
                      {autoConvert.totalLooseGeneratedToday.toLocaleString("en-IN")} Units Loose
                    </span>
                  </div>

                  {/* Progress */}
                  <div className="mt-3">
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#e8eff5]">
                      <div
                        className="h-full rounded-l-full bg-[#0057cd]"
                        style={{ width: `${Math.max(8, Math.round(shiftQuotaPct * 0.68))}%` }}
                      />
                      <div
                        className="h-full bg-[#7f30d0]"
                        style={{ width: `${Math.max(4, Math.round(shiftQuotaPct * 0.32))}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-[#595f64]">
                      <span>Shift Quota: 200 Cartons</span>
                      <span className="text-[#161c21]">
                        {shiftQuotaPct}% Executed
                      </span>
                    </div>
                  </div>

                  {/* Channel Pills */}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="flex flex-col rounded-lg bg-[#eef4fb] p-2">
                      <span className="text-[10px] font-semibold text-[#595f64]">
                        Godown A Loose Bay
                      </span>
                      <span className="text-[13px] font-bold tabular-nums text-[#161c21]">
                        {autoConvert.totalCartonsOpenedToday} Ctns (
                        {autoConvert.totalLooseGeneratedToday.toLocaleString("en-IN")} pcs)
                      </span>
                    </div>
                    <div className="flex flex-col rounded-lg bg-[#eef4fb] p-2">
                      <span className="text-[10px] font-semibold text-[#595f64]">
                        Shop POS Live Shelf
                      </span>
                      <span className="text-[13px] font-bold tabular-nums text-[#161c21]">
                        {shopStock.qty.toLocaleString("en-IN")} pcs
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3">
                  <Link
                    href="/godown/operations#auto-convert-report"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#0057cd] to-[#0d6efd] px-4 py-2.5 text-[12px] font-semibold text-white shadow transition-opacity hover:opacity-95"
                  >
                    <span>View Auto-Converted Report</span>
                    <span className="material-symbols-outlined text-[16px]">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </div>

              {/* KPI 1: Main Godown Stock (2 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm sm:col-span-6 xl:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#dae2ff] text-[#0057cd]">
                      <span className="material-symbols-outlined text-[20px]">
                        warehouse
                      </span>
                    </div>
                    <span className="rounded bg-[#dae2ff]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#0057cd]">
                      +5.4%
                    </span>
                  </div>
                  <span className="mt-3 block text-[10px] font-semibold uppercase tracking-wider text-[#595f64]">
                    Main Godown Stock
                  </span>
                  <div className="mt-1 text-[24px] font-semibold tracking-tight tabular-nums text-[#161c21]">
                    {godownStock.qty.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[12px] text-[#595f64]">
                    {sealedCartonsEst.toLocaleString("en-IN")} Sealed Cartons
                  </div>
                </div>
                <div className="mt-3 h-10 w-full">
                  <svg
                    className="h-full w-full text-[#0057cd]"
                    preserveAspectRatio="none"
                    viewBox="0 0 100 35"
                  >
                    <defs>
                      <linearGradient id="kpi-grad-1" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,28 Q15,10 30,22 T60,12 T85,18 L100,5 L100,35 L0,35 Z"
                      fill="url(#kpi-grad-1)"
                    />
                    <path
                      d="M0,28 Q15,10 30,22 T60,12 T85,18 L100,5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>

              {/* KPI 2: Shop Counter Stock (2 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm sm:col-span-6 xl:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e2e9ef] text-[#161c21]">
                      <span className="material-symbols-outlined text-[20px]">
                        storefront
                      </span>
                    </div>
                    <span className="rounded bg-[#ffdad6]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#ba1a1a]">
                      {shopStock.skuCount} SKUs
                    </span>
                  </div>
                  <span className="mt-3 block text-[10px] font-semibold uppercase tracking-wider text-[#595f64]">
                    Shop Counter Stock
                  </span>
                  <div className="mt-1 text-[24px] font-semibold tracking-tight tabular-nums text-[#161c21]">
                    {shopStock.qty.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[12px] text-[#595f64]">
                    Loose Items on Racks
                  </div>
                </div>
                <div className="mt-3 h-10 w-full">
                  <svg
                    className="h-full w-full text-[#595f64]"
                    preserveAspectRatio="none"
                    viewBox="0 0 100 35"
                  >
                    <defs>
                      <linearGradient id="kpi-grad-2" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,20 Q20,30 40,15 T75,22 L100,8 L100,35 L0,35 Z"
                      fill="url(#kpi-grad-2)"
                    />
                    <path
                      d="M0,20 Q20,30 40,15 T75,22 L100,8"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>

              {/* KPI 3: Active Online Orders (2 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm sm:col-span-6 xl:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#efdbff] text-[#7f30d0]">
                      <span className="material-symbols-outlined text-[20px]">
                        shopping_cart_checkout
                      </span>
                    </div>
                    <span className="rounded bg-[#ffdad6]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#ba1a1a]">
                      {pendingOrdersCount} Pick Pending
                    </span>
                  </div>
                  <span className="mt-3 block text-[10px] font-semibold uppercase tracking-wider text-[#595f64]">
                    Active Online Orders
                  </span>
                  <div className="mt-1 text-[24px] font-semibold tracking-tight tabular-nums text-[#161c21]">
                    {pendingOrdersCount}
                  </div>
                  <div className="text-[12px] text-[#595f64]">
                    100% Godown Fulfilment
                  </div>
                </div>
                <div className="mt-3 h-10 w-full">
                  <svg
                    className="h-full w-full text-[#7f30d0]"
                    preserveAspectRatio="none"
                    viewBox="0 0 100 35"
                  >
                    <defs>
                      <linearGradient id="kpi-grad-3" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,30 Q25,8 50,18 T80,10 L100,14 L100,35 L0,35 Z"
                      fill="url(#kpi-grad-3)"
                    />
                    <path
                      d="M0,30 Q25,8 50,18 T80,10 L100,14"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>

              {/* KPI 4: Van Dispatches Today (2 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm sm:col-span-6 xl:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#dbe0e6] text-[#5d6368]">
                      <span className="material-symbols-outlined text-[20px]">
                        local_shipping
                      </span>
                    </div>
                    <span className="rounded bg-[#dae2ff]/40 px-1.5 py-0.5 text-[10px] font-semibold text-[#0057cd]">
                      +12.8%
                    </span>
                  </div>
                  <span className="mt-3 block text-[10px] font-semibold uppercase tracking-wider text-[#595f64]">
                    Van Dispatches Today
                  </span>
                  <div className="mt-1 text-[24px] font-semibold tracking-tight tabular-nums text-[#161c21]">
                    18 / 20
                  </div>
                  <div className="text-[12px] text-[#595f64]">
                    Active Field Routes
                  </div>
                </div>
                <div className="mt-3 flex h-10 w-full items-end justify-between gap-1 pt-2">
                  <div className="h-[40%] w-full rounded-t bg-[#0057cd]/20 transition-all hover:bg-[#0057cd]" />
                  <div className="h-[60%] w-full rounded-t bg-[#0057cd]/20 transition-all hover:bg-[#0057cd]" />
                  <div className="h-[50%] w-full rounded-t bg-[#0057cd]/20 transition-all hover:bg-[#0057cd]" />
                  <div className="h-[75%] w-full rounded-t bg-[#0057cd]/20 transition-all hover:bg-[#0057cd]" />
                  <div className="h-[65%] w-full rounded-t bg-[#0057cd]/20 transition-all hover:bg-[#0057cd]" />
                  <div className="h-[90%] w-full rounded-t bg-[#0057cd]/20 transition-all hover:bg-[#0057cd]" />
                  <div className="h-[95%] w-full rounded-t bg-[#0057cd]" />
                </div>
              </div>
            </div>

            {/* ROW 2: Fulfilment Mix (4 cols) + Grouped Movement Bar Chart (8 cols) */}
            <div className="grid grid-cols-12 gap-6">
              {/* Fulfilment Mix Donut (4 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between pb-1">
                    <h2 className="text-[16px] font-semibold text-[#161c21]">
                      Warehouse Fulfilment Mix
                    </h2>
                    <Link
                      href="/godown"
                      className="rounded-lg p-1 text-[#727787] transition-colors hover:bg-[#e8eff5] hover:text-[#161c21]"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        more_vert
                      </span>
                    </Link>
                  </div>
                  <p className="text-[12px] text-[#595f64]">
                    Asset dispersion across godown floors and front counters
                  </p>

                  <div className="relative my-6 flex flex-col items-center justify-center">
                    <svg className="h-48 w-48 -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="transparent"
                        stroke="#e8eff5"
                        strokeWidth="12"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="transparent"
                        stroke="#0057cd"
                        strokeDasharray="289"
                        strokeDashoffset="133"
                        strokeLinecap="round"
                        strokeWidth="12"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="transparent"
                        stroke="#7f30d0"
                        strokeDasharray="289"
                        strokeDashoffset="208"
                        strokeLinecap="round"
                        strokeWidth="12"
                        transform="rotate(194.4 60 60)"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="transparent"
                        stroke="#595f64"
                        strokeDasharray="289"
                        strokeDashoffset="237"
                        strokeLinecap="round"
                        strokeWidth="12"
                        transform="rotate(295.2 60 60)"
                      />
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[10px] font-semibold uppercase text-[#595f64]">
                        Total Stock
                      </span>
                      <span className="text-[24px] font-bold tabular-nums text-[#161c21]">
                        ₹1.42 Cr
                      </span>
                      <span className="text-[10px] font-semibold text-[#0057cd]">
                        Healthy Flow
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between rounded-lg bg-[#eef4fb] p-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 shrink-0 rounded-full bg-[#0057cd]" />
                        <span className="text-[12px] font-medium text-[#161c21]">
                          Wholesale Sealed Cartons
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold tabular-nums text-[#161c21]">
                          54%
                        </span>
                        <span className="text-[12px] text-[#595f64]">
                          (₹76.8L)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#eef4fb] p-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 shrink-0 rounded-full bg-[#7f30d0]" />
                        <span className="text-[12px] font-medium text-[#161c21]">
                          Godown Loose Buffer
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold tabular-nums text-[#161c21]">
                          28%
                        </span>
                        <span className="text-[12px] text-[#595f64]">
                          (₹39.7L)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#eef4fb] p-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 shrink-0 rounded-full bg-[#595f64]" />
                        <span className="text-[12px] font-medium text-[#161c21]">
                          Shop POS Loose Shelves
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold tabular-nums text-[#161c21]">
                          18%
                        </span>
                        <span className="text-[12px] text-[#595f64]">
                          (₹25.5L)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3 text-[10px] font-semibold text-[#595f64]">
                  <span>Audit checked 22 mins ago</span>
                  <Link
                    href="/godown/operations"
                    className="text-[#0057cd] hover:underline"
                  >
                    Discrepancy Log (0)
                  </Link>
                </div>
              </div>

              {/* Wholesale Inward vs Outward Dispatches (8 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm lg:col-span-8">
                <div>
                  <div className="flex flex-col justify-between gap-2 pb-1 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#161c21]">
                        Wholesale Inward vs Outward Dispatches
                      </h2>
                      <p className="text-[12px] text-[#595f64]">
                        Jan - Sep volume dynamics (Carton loads received vs Units Dispatched to routes)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-sm bg-[#0057cd]" />
                        <span className="text-[11px] font-medium text-[#595f64]">
                          Inward Cartons
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-sm bg-[#7f30d0]" />
                        <span className="text-[11px] font-medium text-[#595f64]">
                          Units Dispatched (x20)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Highlight Metric Badges */}
                  <div className="my-4 flex flex-wrap items-center gap-4 rounded-xl bg-[#eef4fb] p-3">
                    <div className="flex flex-col pr-4">
                      <span className="text-[10px] font-semibold uppercase text-[#595f64]">
                        Monthly Inward Avg
                      </span>
                      <span className="text-[16px] font-bold tabular-nums text-[#161c21]">
                        1,840 Cartons
                      </span>
                    </div>
                    <div className="flex flex-col px-4">
                      <span className="text-[10px] font-semibold uppercase text-[#595f64]">
                        YTD Units Dispatched
                      </span>
                      <span className="text-[16px] font-bold tabular-nums text-[#7f30d0]">
                        44,210 Units
                      </span>
                    </div>
                    <div className="ml-auto flex flex-col pl-4">
                      <span className="text-[10px] font-semibold uppercase text-[#595f64]">
                        Turnover Rate
                      </span>
                      <span className="text-[16px] font-bold tabular-nums text-[#0057cd]">
                        6.8x / Quarter
                      </span>
                    </div>
                  </div>

                  {/* Custom SVG Grouped Chart */}
                  <div className="mt-2 h-64 w-full">
                    <svg
                      className="h-full w-full"
                      preserveAspectRatio="none"
                      viewBox="0 0 680 220"
                    >
                      <line
                        stroke="#dee3ea"
                        strokeDasharray="3 3"
                        x1="40"
                        x2="660"
                        y1="20"
                        y2="20"
                      />
                      <line
                        stroke="#dee3ea"
                        strokeDasharray="3 3"
                        x1="40"
                        x2="660"
                        y1="70"
                        y2="70"
                      />
                      <line
                        stroke="#dee3ea"
                        strokeDasharray="3 3"
                        x1="40"
                        x2="660"
                        y1="120"
                        y2="120"
                      />
                      <line
                        stroke="#dee3ea"
                        strokeDasharray="3 3"
                        x1="40"
                        x2="660"
                        y1="170"
                        y2="170"
                      />
                      <line
                        stroke="#727787"
                        strokeWidth="1"
                        x1="40"
                        x2="660"
                        y1="190"
                        y2="190"
                      />

                      <text
                        fill="#595f64"
                        fontSize="10"
                        textAnchor="end"
                        x="32"
                        y="24"
                      >
                        2,500
                      </text>
                      <text
                        fill="#595f64"
                        fontSize="10"
                        textAnchor="end"
                        x="32"
                        y="74"
                      >
                        1,800
                      </text>
                      <text
                        fill="#595f64"
                        fontSize="10"
                        textAnchor="end"
                        x="32"
                        y="124"
                      >
                        1,200
                      </text>
                      <text
                        fill="#595f64"
                        fontSize="10"
                        textAnchor="end"
                        x="32"
                        y="174"
                      >
                        600
                      </text>

                      {MOVEMENT_MONTHS.map((m, idx) => {
                        const x = 60 + idx * 70;
                        return (
                          <g key={m.month} transform={`translate(${x}, 0)`}>
                            <rect
                              fill="#0057cd"
                              height={m.inward}
                              rx="3"
                              width="16"
                              x="0"
                              y={190 - m.inward}
                            />
                            <rect
                              fill="#7f30d0"
                              height={m.outward}
                              rx="3"
                              width="16"
                              x="20"
                              y={190 - m.outward}
                            />
                            <text
                              fill="#595f64"
                              fontSize="11"
                              textAnchor="middle"
                              x="18"
                              y="206"
                            >
                              {m.month}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3 text-[11px] font-medium text-[#595f64]">
                  <span>
                    Target variance:{" "}
                    <strong className="text-[#0057cd]">+4.2%</strong> above Q3
                    wholesale commitment
                  </span>
                  <Link
                    href="/admin/reports"
                    className="flex items-center gap-1 font-semibold text-[#0057cd] hover:underline"
                  >
                    <span>Detailed Ledger Breakdown</span>
                    <span className="material-symbols-outlined text-[16px]">
                      chevron_right
                    </span>
                  </Link>
                </div>
              </div>
            </div>

            {/* ROW 3: 3 Column Panels (Department Operations, Fast-Moving SKUs, Van Sales Leaderboard) */}
            <div className="grid grid-cols-12 gap-6">
              {/* Portal 1: Department Operations */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm md:col-span-6 lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between pb-1">
                    <h2 className="text-[16px] font-semibold text-[#161c21]">
                      Department Operations
                    </h2>
                    <span className="material-symbols-outlined text-[20px] text-[#595f64]">
                      bolt
                    </span>
                  </div>
                  <p className="text-[12px] text-[#595f64]">
                    Instant lane transition for dispatch coordinators
                  </p>

                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      href="/godown"
                      className="group flex items-center justify-between rounded-xl bg-[#eef4fb] p-2.5 transition-all hover:bg-[#dae2ff]/30"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0057cd] shadow-sm transition-transform group-hover:scale-105">
                          <span className="material-symbols-outlined text-[20px]">
                            warehouse
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[14px] font-semibold text-[#161c21] transition-colors group-hover:text-[#0057cd]">
                            Main Godown Intake
                          </span>
                          <span className="text-[12px] text-[#595f64]">
                            Bay 01-04 active unloading
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#dde3ea] px-2 py-0.5 text-[10px] font-semibold text-[#595f64]">
                        96% Synced
                      </span>
                    </Link>

                    <Link
                      href="/godown/operations"
                      className="group flex items-center justify-between rounded-xl bg-[#eef4fb] p-2.5 transition-all hover:bg-[#efdbff]/30"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#7f30d0] shadow-sm transition-transform group-hover:scale-105">
                          <span className="material-symbols-outlined text-[20px]">
                            inventory_2
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[14px] font-semibold text-[#161c21] transition-colors group-hover:text-[#7f30d0]">
                            Carton Kholo Buffer
                          </span>
                          <span className="text-[12px] text-[#595f64]">
                            Breakage &amp; unbundling bay
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#efdbff] px-2 py-0.5 text-[10px] font-semibold text-[#2b0052]">
                        {autoConvert.totalCartonsOpenedToday} Today
                      </span>
                    </Link>

                    <Link
                      href="/van"
                      className="group flex items-center justify-between rounded-xl bg-[#eef4fb] p-2.5 transition-all hover:bg-[#dae2ff]/30"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0057cd] shadow-sm transition-transform group-hover:scale-105">
                          <span className="material-symbols-outlined text-[20px]">
                            point_of_sale
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[14px] font-semibold text-[#161c21] transition-colors group-hover:text-[#0057cd]">
                            Marketing / Van Sales PWA
                          </span>
                          <span className="text-[12px] text-[#595f64]">
                            Spot orders, spot cash collection
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#dae2ff] px-2 py-0.5 text-[10px] font-semibold text-[#0057cd]">
                        18 Vans Live
                      </span>
                    </Link>

                    <Link
                      href="/shop/pos"
                      className="group flex items-center justify-between rounded-xl bg-[#eef4fb] p-2.5 transition-all hover:bg-[#dbe0e6]"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#161c21] shadow-sm transition-transform group-hover:scale-105">
                          <span className="material-symbols-outlined text-[20px]">
                            storefront
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[14px] font-semibold text-[#161c21] transition-colors group-hover:text-[#0057cd]">
                            Shop Walk-in Counter
                          </span>
                          <span className="text-[12px] text-[#595f64]">
                            Thermal bill terminal #1, #2
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#dde3ea] px-2 py-0.5 text-[10px] font-semibold text-[#595f64]">
                        Ready
                      </span>
                    </Link>

                    <Link
                      href="/delivery"
                      className="group flex items-center justify-between rounded-xl bg-[#eef4fb] p-2.5 transition-all hover:bg-[#dae2ff]/30"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0057cd] shadow-sm transition-transform group-hover:scale-105">
                          <span className="material-symbols-outlined text-[20px]">
                            two_wheeler
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[14px] font-semibold text-[#161c21] transition-colors group-hover:text-[#0057cd]">
                            Delivery Staff App
                          </span>
                          <span className="text-[12px] text-[#595f64]">
                            Rider assignments &amp; GPS
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#dae2ff] px-2 py-0.5 text-[10px] font-semibold text-[#0057cd]">
                        11 Active
                      </span>
                    </Link>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3">
                  <span className="text-[11px] font-medium text-[#595f64]">
                    All portals logged under Single Sign-On
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-[#727787]">
                    lock
                  </span>
                </div>
              </div>

              {/* Portal 2: Fast-Moving Wholesale SKUs */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm md:col-span-6 lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between pb-1">
                    <h2 className="text-[16px] font-semibold text-[#161c21]">
                      Fast-Moving SKUs
                    </h2>
                    <span className="text-[10px] font-semibold uppercase text-[#595f64]">
                      Today&apos;s Velocity
                    </span>
                  </div>
                  <p className="text-[12px] text-[#595f64]">
                    High-frequency wholesale items nearing threshold
                  </p>

                  <div className="mt-4 flex flex-col gap-2.5">
                    {[
                      {
                        icon: "grain",
                        name: "Basmati Rice Premium 25kg",
                        sku: "JMD-RIC-982",
                        qty: "340 Bags",
                        status: "Optimal",
                        low: false,
                        statusClass: "text-[#0057cd]",
                      },
                      {
                        icon: "opacity",
                        name: "Refined Soy Oil 15L Tin",
                        sku: "JMD-OIL-114",
                        qty: "188 Tins",
                        status: "Stable",
                        low: false,
                        statusClass: "text-[#0057cd]",
                      },
                      {
                        icon: "warning",
                        name: "Toor Dal Desi 30kg",
                        sku: "JMD-DAL-043",
                        qty: "19 Sacks",
                        status: "Low Stock",
                        low: true,
                        statusClass: "text-[#ba1a1a]",
                      },
                      {
                        icon: "cookie",
                        name: "M-30 Crystal Sugar 50kg",
                        sku: "JMD-SUG-501",
                        qty: "512 Bags",
                        status: "Surplus",
                        low: false,
                        statusClass: "text-[#0057cd]",
                      },
                      {
                        icon: "eco",
                        name: "Chana Dal Special 30kg",
                        sku: "JMD-DAL-088",
                        qty: "76 Sacks",
                        status: "Refill Soon",
                        low: false,
                        statusClass: "text-[#595f64]",
                      },
                    ].map((item) => (
                      <div
                        key={item.sku}
                        className={`flex items-center justify-between rounded-xl p-2.5 ${
                          item.low ? "bg-[#ffdad6]/25" : "bg-[#eef4fb]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ${
                              item.low ? "text-[#ba1a1a]" : "text-[#0057cd]"
                            }`}
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              {item.icon}
                            </span>
                          </div>
                          <div className="flex min-w-0 flex-col">
                            <span
                              className={`truncate text-[12px] font-semibold ${
                                item.low ? "text-[#ba1a1a]" : "text-[#161c21]"
                              }`}
                            >
                              {item.name}
                            </span>
                            <span className="text-[11px] text-[#595f64]">
                              SKU: {item.sku}
                            </span>
                          </div>
                        </div>
                        <div className="ml-2 flex shrink-0 flex-col items-end">
                          <span
                            className={`text-[13px] font-bold tabular-nums ${
                              item.low ? "text-[#ba1a1a]" : "text-[#161c21]"
                            }`}
                          >
                            {item.qty}
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${item.statusClass}`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3">
                  <Link
                    href="/admin"
                    className="text-[12px] font-semibold text-[#0057cd] hover:underline"
                  >
                    Reorder Low Stock SKUs (PO Draft)
                  </Link>
                  <span className="material-symbols-outlined text-[16px] text-[#0057cd]">
                    send
                  </span>
                </div>
              </div>

              {/* Portal 3: Top Route Drivers & Salesmen Leaderboard */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm lg:col-span-4">
                <div>
                  <div className="flex items-center justify-between pb-1">
                    <h2 className="text-[16px] font-semibold text-[#161c21]">
                      Van Sales Leaderboard
                    </h2>
                    <span className="rounded-full bg-[#dae2ff] px-2 py-0.5 text-[10px] font-bold text-[#0057cd]">
                      Shift Ranking
                    </span>
                  </div>
                  <p className="text-[12px] text-[#595f64]">
                    Route performance, cash collected &amp; delivery speed
                  </p>

                  <div className="mt-4 flex flex-col gap-1.5">
                    {[
                      {
                        initials: "VV",
                        name: "Vikas Verma",
                        rating: "4.9",
                        route: "Van 04 (North Ring Market)",
                        amount: "₹1,42,800",
                        drops: "28/28 Drops",
                        avatarCls:
                          "bg-[#0057cd] text-white ring-[#0057cd]/20",
                        dropCls: "text-[#0057cd]",
                      },
                      {
                        initials: "AP",
                        name: "Amit Patel",
                        rating: "4.8",
                        route: "Van 02 (Industrial Extension)",
                        amount: "₹1,18,400",
                        drops: "24/25 Drops",
                        avatarCls:
                          "bg-[#7f30d0] text-white ring-[#7f30d0]/20",
                        dropCls: "text-[#0057cd]",
                      },
                      {
                        initials: "SK",
                        name: "Suresh Kumar",
                        rating: "4.8",
                        route: "Van 08 (Old Mandi Bypass)",
                        amount: "₹96,250",
                        drops: "19/22 Drops",
                        avatarCls:
                          "bg-[#595f64] text-white ring-[#595f64]/20",
                        dropCls: "text-[#0057cd]",
                      },
                      {
                        initials: "RY",
                        name: "Ramesh Yadav",
                        rating: "4.7",
                        route: "Van 11 (Sector 4 Market)",
                        amount: "₹84,900",
                        drops: "17/20 Drops",
                        avatarCls:
                          "bg-[#dde3ea] text-[#161c21] ring-[#c2c6d8]/40",
                        dropCls: "text-[#595f64]",
                      },
                      {
                        initials: "DS",
                        name: "Deepak Singh",
                        rating: "4.9",
                        route: "Van 05 (Railway Yard Lane)",
                        amount: "₹78,100",
                        drops: "16/18 Drops",
                        avatarCls:
                          "bg-[#dde3ea] text-[#161c21] ring-[#c2c6d8]/40",
                        dropCls: "text-[#595f64]",
                      },
                    ].map((driver) => (
                      <div
                        key={driver.initials}
                        className="flex items-center justify-between rounded-xl p-2 transition-colors hover:bg-[#eef4fb]"
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-2 ${driver.avatarCls}`}
                          >
                            {driver.initials}
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[12px] font-semibold text-[#161c21]">
                                {driver.name}
                              </span>
                              <span className="text-[10px] font-medium text-[#595f64]">
                                ★ {driver.rating}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#595f64]">
                              {driver.route}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-[13px] font-bold tabular-nums text-[#161c21]">
                            {driver.amount}
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${driver.dropCls}`}
                          >
                            {driver.drops}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3">
                  <span className="text-[11px] font-medium text-[#595f64]">
                    Fleet Cash Reconciliation: ₹5,20,450
                  </span>
                  <Link
                    href="/godown/van-issues"
                    className="text-[12px] font-semibold text-[#0057cd] hover:underline"
                  >
                    Cash Intake
                  </Link>
                </div>
              </div>
            </div>

            {/* ROW 4: Recent Orders Table (6 cols) + Stacked Dual Metrics (3 cols) + Monthly Quota (3 cols) */}
            <div className="grid grid-cols-12 gap-6">
              {/* Recent Fulfillment Ledger Table (6 cols) */}
              <div className="col-span-12 flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-6 shadow-sm lg:col-span-6">
                <div>
                  <div className="flex flex-col justify-between gap-2 pb-1 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#161c21]">
                        Recent Fulfillment Ledger
                      </h2>
                      <p className="text-[12px] text-[#595f64]">
                        Live stream of inwards, pick lists and counters
                      </p>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg bg-[#e8eff5] p-1 text-[11px]">
                      {(
                        [
                          { id: "ALL", label: "All" },
                          { id: "CARTON", label: "Carton Kholo" },
                          { id: "B2B", label: "B2B" },
                          { id: "VAN", label: "Van Sales" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setLedgerTab(tab.id)}
                          className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                            ledgerTab === tab.id
                              ? "bg-white font-semibold text-[#161c21] shadow-xs"
                              : "text-[#595f64] hover:text-[#161c21]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-[#eef4fb] text-[10px] font-semibold uppercase tracking-wider text-[#595f64]">
                          <th className="rounded-l-lg px-3 py-2.5">
                            Reference ID
                          </th>
                          <th className="px-3 py-2.5">Channel / Entity</th>
                          <th className="px-3 py-2.5">Items / Vol</th>
                          <th className="px-3 py-2.5 text-right">Amount</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="rounded-r-lg px-3 py-2.5 text-right">
                            Time
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e2e9ef]/50 text-[12px] text-[#161c21]">
                        {ledgerRows.length > 0 ? (
                          ledgerRows.map((row) => (
                            <tr
                              key={row.id}
                              className="transition-colors hover:bg-[#eef4fb]/50"
                            >
                              <td
                                className={`px-3 py-3 font-semibold ${
                                  row.status === "Auto-Conv"
                                    ? "text-[#7f30d0]"
                                    : "text-[#0057cd]"
                                }`}
                              >
                                #{row.orderNumber}
                              </td>
                              <td className="px-3 py-3">
                                <span className="block font-medium">
                                  {row.customerName}
                                </span>
                                <span className="text-[11px] text-[#595f64]">
                                  {row.channel}
                                </span>
                              </td>
                              <td className="px-3 py-3 tabular-nums">
                                {row.status === "Auto-Conv"
                                  ? `${row.totalAmount} Ctns`
                                  : `${row.itemCount} Items`}
                              </td>
                              <td className="px-3 py-3 text-right font-semibold tabular-nums">
                                {row.status === "Auto-Conv"
                                  ? `+${row.itemCount} pcs`
                                  : `₹${row.totalAmount.toLocaleString("en-IN")}`}
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    row.status === "Auto-Conv"
                                      ? "bg-[#efdbff] text-[#2b0052]"
                                      : row.status === "DELIVERED"
                                      ? "bg-[#dae2ff] text-[#0057cd]"
                                      : "bg-[#e2e9ef] text-[#595f64]"
                                  }`}
                                >
                                  {row.status}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-right text-[#595f64]">
                                {row.createdAtLabel}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={6}
                              className="px-3 py-8 text-center text-[12px] text-[#595f64]"
                            >
                              No recent ledger transactions recorded for this filter.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between pt-3 text-[11px] font-medium text-[#595f64]">
                  <span>
                    Showing {ledgerRows.length} recent transactions today
                  </span>
                  <Link
                    href="/admin/orders"
                    className="flex items-center gap-1 font-semibold text-[#0057cd] hover:underline"
                  >
                    <span>View Full Daybook</span>
                    <span className="material-symbols-outlined text-[16px]">
                      arrow_forward
                    </span>
                  </Link>
                </div>
              </div>

              {/* Stacked Dual Metrics (3 cols) */}
              <div className="col-span-12 flex flex-col gap-4 md:col-span-6 lg:col-span-3">
                {/* Top Half: Day Dispatch Progress */}
                <div className="flex flex-1 flex-col justify-between rounded-2xl bg-white p-4 shadow-sm">
                  <div>
                    <div className="flex items-center justify-between pb-1">
                      <span className="text-[10px] font-semibold uppercase text-[#595f64]">
                        Day Dispatch Progress
                      </span>
                      <span className="text-[13px] font-bold tabular-nums text-[#0057cd]">
                        88%
                      </span>
                    </div>
                    <div className="mt-1 text-[20px] font-bold tabular-nums text-[#161c21]">
                      ₹8,42,100
                    </div>
                    <span className="text-[12px] text-[#595f64]">
                      Target: ₹9.50L by 8:00 PM
                    </span>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#e8eff5]">
                      <div
                        className="h-full rounded-full bg-[#0057cd]"
                        style={{ width: "88%" }}
                      />
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1 pt-3 text-[10px]">
                    <div>
                      <span className="block text-[#595f64]">Van Sale</span>
                      <span className="font-bold text-[#161c21]">54%</span>
                    </div>
                    <div>
                      <span className="block text-[#595f64]">Direct B2B</span>
                      <span className="font-bold text-[#161c21]">32%</span>
                    </div>
                    <div>
                      <span className="block text-[#595f64]">Logistics</span>
                      <span className="font-bold text-[#161c21]">14%</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Half: Weekly Velocity */}
                <div className="flex flex-1 flex-col justify-between rounded-2xl bg-white p-4 shadow-sm">
                  <div>
                    <div className="flex items-center justify-between pb-1">
                      <span className="text-[10px] font-semibold uppercase text-[#595f64]">
                        Weekly Velocity
                      </span>
                      <span className="rounded bg-[#dae2ff]/40 px-2 py-0.5 text-[10px] font-semibold text-[#0057cd]">
                        +18.4%
                      </span>
                    </div>
                    <div className="mt-1 text-[20px] font-bold tabular-nums text-[#161c21]">
                      ₹38.4 Lakhs
                    </div>
                    <span className="text-[12px] text-[#595f64]">
                      7-day rolling revenue aggregate
                    </span>
                  </div>
                  <div className="mt-3 flex h-12 w-full items-end justify-between gap-1.5 pt-1">
                    <div
                      className="h-[45%] flex-1 rounded bg-[#dde3ea] transition-all hover:bg-[#0057cd]"
                      title="Mon: 4.8L"
                    />
                    <div
                      className="h-[60%] flex-1 rounded bg-[#dde3ea] transition-all hover:bg-[#0057cd]"
                      title="Tue: 5.2L"
                    />
                    <div
                      className="h-[55%] flex-1 rounded bg-[#dde3ea] transition-all hover:bg-[#0057cd]"
                      title="Wed: 5.0L"
                    />
                    <div
                      className="h-[70%] flex-1 rounded bg-[#dde3ea] transition-all hover:bg-[#0057cd]"
                      title="Thu: 5.9L"
                    />
                    <div
                      className="h-[85%] flex-1 rounded bg-[#dde3ea] transition-all hover:bg-[#0057cd]"
                      title="Fri: 6.4L"
                    />
                    <div
                      className="h-[90%] flex-1 rounded bg-[#dde3ea] transition-all hover:bg-[#0057cd]"
                      title="Sat: 6.8L"
                    />
                    <div
                      className="h-[65%] flex-1 rounded bg-[#0057cd] transition-all"
                      title="Sun: 4.3L"
                    />
                  </div>
                </div>
              </div>

              {/* Monthly Quota Progress Gauge (3 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm md:col-span-6 lg:col-span-3">
                <div>
                  <div className="flex items-center justify-between pb-1">
                    <h2 className="text-[16px] font-semibold text-[#161c21]">
                      Monthly Quota
                    </h2>
                    <span className="rounded-full bg-[#efdbff] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#2b0052]">
                      {currentMonthShort}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#595f64]">
                    Target progress across whole group
                  </p>

                  <div className="relative my-4 flex flex-col items-center justify-center">
                    <svg className="h-40 w-40 -rotate-90" viewBox="0 0 100 100">
                      <defs>
                        <linearGradient
                          id="gauge-grad"
                          x1="0"
                          x2="1"
                          y1="0"
                          y2="1"
                        >
                          <stop offset="0%" stopColor="#0057cd" />
                          <stop offset="100%" stopColor="#7f30d0" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        stroke="#e8eff5"
                        strokeWidth="10"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        stroke="url(#gauge-grad)"
                        strokeDasharray="251.2"
                        strokeDashoffset="55.2"
                        strokeLinecap="round"
                        strokeWidth="10"
                      />
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[24px] font-bold tabular-nums text-[#161c21]">
                        78%
                      </span>
                      <span className="text-[10px] font-medium uppercase text-[#595f64]">
                        Achieved
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 text-center">
                    <div className="text-[16px] font-bold tabular-nums text-[#161c21]">
                      ₹1.40 Cr / ₹1.80 Cr
                    </div>
                    <span className="text-[12px] text-[#595f64]">
                      Remaining: ₹40,00,000 in current cycle
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3">
                  <Link
                    href="/admin/reports"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#e8eff5] px-3 py-2 text-[12px] font-semibold text-[#161c21] transition-colors hover:bg-[#e2e9ef]"
                  >
                    <span className="material-symbols-outlined text-[18px] text-[#7f30d0]">
                      analytics
                    </span>
                    <span>Open GST &amp; Tally Reports</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
