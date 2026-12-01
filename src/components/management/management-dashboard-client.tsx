"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  HelpCircle,
  Home,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  type LucideIcon,
  MapPin,
  Menu,
  MoreVertical,
  PackageOpen,
  PlusCircle,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  Warehouse,
  X,
  Zap,
} from "lucide-react";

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
  icon: LucideIcon;
  badge?: string;
};

type NavGroup = {
  section: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    section: "Operations",
    items: [
      { label: "Management Overview", href: "/management", icon: LayoutDashboard },
      { label: "Main Godown & Warehouse", href: "/godown", icon: Warehouse },
      {
        label: "Carton Kholo → Loose",
        href: "/godown/operations",
        icon: PackageOpen,
      },
      {
        label: "Online Orders & Pick Lists",
        href: "/admin/orders",
        icon: ShoppingBag,
      },
      {
        label: "Van Issue & Return",
        href: "/godown/van-issues",
        icon: ClipboardList,
      },
    ],
  },
  {
    section: "Channels & POS",
    items: [
      { label: "Marketing / Van Sales PWA", href: "/van", icon: Truck },
      { label: "Shop Walk-In POS", href: "/shop/pos", icon: Store },
      { label: "Delivery Staff App", href: "/delivery", icon: MapPin },
    ],
  },
  {
    section: "Accounts & Admin",
    items: [
      { label: "Owner & Admin Dashboard", href: "/admin", icon: ShieldCheck },
      {
        label: "GST, Daybook & Tally",
        href: "/admin/reports",
        icon: BarChart3,
      },
      { label: "View Public Store", href: "/", icon: ExternalLink },
    ],
  },
];

const QUICK_LAUNCH_MODULES = [
  {
    title: "Main Godown Intake",
    subtitle: "Carton + loose stock, GRN & load sheets",
    href: "/godown",
    badge: "Active",
    badgeTone: "bg-[#0d6efd]/10 text-[#0d6efd]",
    icon: Warehouse,
    iconColor: "text-[#0d6efd]",
  },
  {
    title: "Carton Kholo Buffer",
    subtitle: "Convert cartons to loose & reverse entries",
    href: "/godown/operations",
    badge: "Auto-Sync",
    badgeTone: "bg-[#7928ca]/10 text-[#7928ca]",
    icon: PackageOpen,
    iconColor: "text-[#7928ca]",
  },
  {
    title: "Marketing / Van Sales PWA",
    subtitle: "Spot billing & evening godown return",
    href: "/van",
    badge: "Live PWA",
    badgeTone: "bg-[#02c27a]/12 text-[#02c27a]",
    icon: Truck,
    iconColor: "text-[#02c27a]",
  },
  {
    title: "Shop Walk-in Counter",
    subtitle: "Retail counter POS from shop loose stock",
    href: "/shop/pos",
    badge: "POS Ready",
    badgeTone: "bg-[#eff1f3] text-[#474747]",
    icon: Store,
    iconColor: "text-[#474747]",
  },
  {
    title: "Delivery Staff App",
    subtitle: "Assigned routes, COD/UPI & POD",
    href: "/delivery",
    badge: "Dispatch",
    badgeTone: "bg-[#0dcaf0]/15 text-[#0aa2c0]",
    icon: MapPin,
    iconColor: "text-[#0aa2c0]",
  },
];

const FAST_MOVING_SKUS = [
  {
    name: "Basmati Rice Premium 25kg",
    sku: "JMD-RIC-982",
    qty: "340 Bags",
    status: "Optimal",
    statusTone: "text-[#02c27a]",
    low: false,
  },
  {
    name: "Refined Soy Oil 15L Tin",
    sku: "JMD-OIL-114",
    qty: "188 Tins",
    status: "Stable",
    statusTone: "text-[#0d6efd]",
    low: false,
  },
  {
    name: "Toor Dal Desi 30kg",
    sku: "JMD-DAL-043",
    qty: "19 Sacks",
    status: "Low Stock",
    statusTone: "text-[#fc185a]",
    low: true,
  },
  {
    name: "M-30 Crystal Sugar 50kg",
    sku: "JMD-SUG-501",
    qty: "512 Bags",
    status: "Surplus",
    statusTone: "text-[#02c27a]",
    low: false,
  },
  {
    name: "Chana Dal Special 30kg",
    sku: "JMD-DAL-088",
    qty: "76 Sacks",
    status: "Refill Soon",
    statusTone: "text-[#b38600]",
    low: false,
  },
];

const VAN_LEADERBOARD = [
  {
    initials: "VV",
    name: "Vikas Verma",
    route: "Van 04 · North Ring Market",
    rating: "4.9",
    amount: "₹1,42,800",
    drops: "28/28 Drops",
    avatarBg: "bg-[#0d6efd] text-white",
  },
  {
    initials: "AP",
    name: "Amit Patel",
    route: "Van 02 · Industrial Extension",
    rating: "4.8",
    amount: "₹1,18,400",
    drops: "24/25 Drops",
    avatarBg: "bg-[#7928ca] text-white",
  },
  {
    initials: "SK",
    name: "Suresh Kumar",
    route: "Van 08 · Old Mandi Bypass",
    rating: "4.8",
    amount: "₹96,250",
    drops: "19/22 Drops",
    avatarBg: "bg-[#02c27a] text-white",
  },
  {
    initials: "RY",
    name: "Ramesh Yadav",
    route: "Van 11 · Sector 4 Market",
    rating: "4.7",
    amount: "₹84,900",
    drops: "17/20 Drops",
    avatarBg: "bg-[#eff1f3] text-[#474747]",
  },
  {
    initials: "DS",
    name: "Deepak Singh",
    route: "Van 05 · Railway Yard Lane",
    rating: "4.9",
    amount: "₹78,100",
    drops: "16/18 Drops",
    avatarBg: "bg-[#eff1f3] text-[#474747]",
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

function getStatusPill(status: string) {
  const s = status.toUpperCase();
  if (s === "DELIVERED" || s === "PAID" || s === "COMPLETED") {
    return "bg-[#02c27a]/12 text-[#02c27a]";
  }
  if (s === "CONFIRMED" || s === "PROCESSING" || s === "AUTO-CONV") {
    return "bg-[#0d6efd]/12 text-[#0d6efd]";
  }
  if (s === "CANCELLED" || s === "FAILED") {
    return "bg-[#fc185a]/12 text-[#fc185a]";
  }
  return "bg-[#ffc107]/15 text-[#b38600]";
}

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
  const [ledgerFilter, setLedgerFilter] = useState<"ALL" | "CARTON" | "ORDERS">("ALL");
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
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const allNavItems = useMemo(
    () => NAV_GROUPS.flatMap((g) => g.items),
    []
  );

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allNavItems.slice(0, 6);
    return allNavItems.filter((item) =>
      item.label.toLowerCase().includes(q)
    );
  }, [allNavItems, searchQuery]);

  const ledgerRows = useMemo(() => {
    const convRows: ManagementOrderRow[] = autoConvert.recentConversions.map((c) => ({
      id: `conv-${c.id}`,
      orderNumber: `CVT-${c.id.slice(-4).toUpperCase()}`,
      customerName: c.productName,
      channel: `Carton Kholo · ${c.source}`,
      itemCount: c.looseAdded,
      totalAmount: c.cartonsOpened,
      status: "AUTO-CONV",
      createdAtLabel: c.timeLabel,
    }));

    if (ledgerFilter === "CARTON") return convRows;
    if (ledgerFilter === "ORDERS") return recentOrders;
    return [...convRows.slice(0, 2), ...recentOrders].slice(0, 6);
  }, [autoConvert.recentConversions, ledgerFilter, recentOrders]);

  const quotaPct = Math.min(
    100,
    Math.round((autoConvert.totalCartonsOpenedToday / 200) * 100)
  );

  return (
    <div
      className="min-h-screen bg-[#eff1f3] text-[#5b6166] antialiased"
      style={{ fontFamily: "'Noto Sans', system-ui, sans-serif" }}
    >
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 xl:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Fixed Sidebar */}
      <aside
        onMouseEnter={() => sidebarCollapsed && setSidebarHovered(true)}
        onMouseLeave={() => setSidebarHovered(false)}
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col justify-between border-r border-[#dee2e6] bg-white transition-all duration-300 ease-out ${
          isExpanded ? "w-[260px]" : "w-[70px]"
        } ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full xl:translate-x-0"
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Sidebar Brand Header (70px) */}
          <div className="flex h-[70px] shrink-0 items-center justify-between border-b border-[#dee2e6] px-4">
            <Link href="/management" className="flex min-w-0 items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/jmd-cart-logo.png"
                alt="JMD Cart"
                className="h-9 w-9 shrink-0 rounded-lg border border-[#dee2e6] bg-white p-0.5 object-contain"
              />
              {isExpanded && (
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-[16px] font-semibold leading-tight text-[#474747]">
                    JMD Cart
                  </span>
                  <span className="truncate text-[11px] font-medium text-[#939aa0]">
                    management.jmdcart.com
                  </span>
                </div>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 text-[#5b6166] hover:bg-[#eff1f3] xl:hidden"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          {/* Scrollable Nav Tree */}
          <div className="flex-1 overflow-y-auto px-3 py-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.section} className="mb-5">
                {isExpanded && (
                  <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.8px] text-[#939aa0]">
                    {group.section}
                  </p>
                )}
                <nav className="flex flex-col gap-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.href === "/management";
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        title={!isExpanded ? item.label : undefined}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] transition-colors duration-150 ${
                          isActive
                            ? "bg-[#0d6efd]/10 font-semibold text-[#0d6efd]"
                            : "font-medium text-[#5b6166] hover:bg-[#f8f9fa] hover:text-[#474747]"
                        }`}
                      >
                        <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={1.75} />
                        {isExpanded && (
                          <span className="truncate">{item.label}</span>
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
        <div className="shrink-0 border-t border-[#dee2e6] bg-white p-3">
          <div className="flex items-center justify-between rounded-lg bg-[#f8f9fa] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#02c27a]" />
              {isExpanded && (
                <span className="truncate text-[12px] font-medium text-[#5b6166]">
                  Godown Sync Live
                </span>
              )}
            </div>
            {isExpanded && (
              <Link
                href="/admin/reports"
                className="text-[#0d6efd] hover:text-[#0a58ca]"
                title="Reports & Help"
              >
                <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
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
        {/* Top Fixed Navbar (70px) */}
        <header
          className={`fixed top-0 right-0 left-0 z-40 flex h-[70px] items-center justify-between border-b border-[#dee2e6] bg-white/95 px-6 backdrop-blur-md transition-all duration-300 ease-out ${
            sidebarCollapsed ? "xl:left-[70px]" : "xl:left-[260px]"
          }`}
        >
          {/* Left: Toggle + Global Search */}
          <div className="flex flex-1 items-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 1200) {
                  setMobileMenuOpen((v) => !v);
                } else {
                  setSidebarCollapsed((v) => !v);
                }
              }}
              aria-label="Toggle sidebar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5b6166] transition-colors hover:bg-[#eff1f3] hover:text-[#474747]"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>

            <div ref={searchBoxRef} className="relative w-full max-w-md">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#939aa0]"
                strokeWidth={1.75}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search portals, godown, orders, van..."
                className="h-10 w-full rounded-full border border-[#dee2e6] bg-[#f8f9fa] pl-10 pr-14 text-[13px] text-[#474747] placeholder:text-[#939aa0] focus:border-[#0d6efd] focus:bg-white focus:outline-none"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-[#dee2e6] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#939aa0] sm:inline-block">
                ⌘K
              </kbd>

              {/* Search Command Popup */}
              {searchOpen && (
                <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl border border-[#dee2e6] bg-white shadow-[0_0.5rem_1rem_rgba(0,0,0,0.12)]">
                  <div className="border-b border-[#dee2e6] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#939aa0]">
                    Quick Jump Portals
                  </div>
                  <div className="max-h-72 divide-y divide-[#dee2e6]/60 overflow-y-auto">
                    {filteredSearchItems.length > 0 ? (
                      filteredSearchItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-[13px] text-[#474747] transition-colors hover:bg-[#f8f9fa]"
                          >
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0d6efd]/10 text-[#0d6efd]">
                              <Icon className="h-4 w-4" strokeWidth={1.75} />
                            </div>
                            <span className="font-medium">{item.label}</span>
                            <ChevronRight className="ml-auto h-4 w-4 text-[#939aa0]" />
                          </Link>
                        );
                      })
                    ) : (
                      <div className="px-4 py-4 text-center text-[13px] text-[#939aa0]">
                        No matching portal found
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Actions & User */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/godown/operations"
              className="hidden items-center gap-1.5 rounded-full border border-[#dee2e6] bg-[#f8f9fa] px-3 py-1.5 text-[12px] font-medium text-[#474747] transition-colors hover:bg-[#eff1f3] md:inline-flex"
            >
              <Warehouse className="h-3.5 w-3.5 text-[#0d6efd]" strokeWidth={1.75} />
              <span>Main Godown</span>
            </Link>

            <Link
              href="/admin/orders"
              aria-label="Pending orders notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#5b6166] transition-colors hover:bg-[#eff1f3] hover:text-[#474747]"
            >
              <Bell className="h-5 w-5" strokeWidth={1.75} />
              {pendingOrdersCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#fc185a] px-1 text-[10px] font-semibold leading-none text-white">
                  {pendingOrdersCount > 99 ? "99+" : pendingOrdersCount}
                </span>
              )}
            </Link>

            <div className="mx-1 hidden h-6 w-px bg-[#dee2e6] sm:block" />

            {user ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dee2e6] bg-[#0d6efd]/10 text-[13px] font-semibold text-[#0d6efd]">
                    {(user.name ?? "ST")
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="hidden flex-col text-left md:flex">
                    <span className="text-[13px] font-semibold leading-tight text-[#474747]">
                      {user.name ?? "Staff User"}
                    </span>
                    <span className="text-[11px] leading-tight text-[#939aa0]">
                      {user.role ?? "Operations"}
                    </span>
                  </div>
                </div>
                <Link
                  href="/logout"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dee2e6] bg-white px-3 text-[12px] font-medium text-[#474747] transition-colors hover:bg-[#f8f9fa]"
                >
                  <LogOut className="h-3.5 w-3.5 text-[#fc185a]" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Logout</span>
                </Link>
              </div>
            ) : (
              <Link
                href="/login?callbackUrl=/management"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0d6efd] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#0a58ca]"
              >
                <LogIn className="h-4 w-4" strokeWidth={1.75} />
                <span>Staff Login</span>
              </Link>
            )}
          </div>
        </header>

        {/* Main Content Wrapper */}
        <main className="min-h-screen pt-[70px] pb-[64px]">
          <div className="mx-auto max-w-[1600px] space-y-6 p-6">
            {/* Breadcrumb & Page Action Bar */}
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[20px] font-semibold text-[#474747]">
                  Dashboard
                </h1>
                <div className="hidden h-5 w-px bg-[#dee2e6] sm:block" />
                <nav
                  aria-label="breadcrumb"
                  className="flex items-center gap-2 text-[13px] text-[#939aa0]"
                >
                  <Link href="/" className="hover:text-[#0d6efd]">
                    <Home className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5" />
                  <span className="font-medium text-[#474747]">
                    Management Hub
                  </span>
                </nav>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dee2e6] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0d6efd]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#02c27a]" />
                  Real-Time Godown Sync
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#dee2e6] bg-white px-3 text-[13px] font-medium text-[#474747]">
                  <Calendar className="h-4 w-4 text-[#939aa0]" strokeWidth={1.75} />
                  <span>{todayLabel}</span>
                </div>
                <Link
                  href="/admin/reports"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#dee2e6] bg-white px-3.5 text-[13px] font-medium text-[#474747] transition-colors hover:bg-[#f8f9fa]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#7928ca]" strokeWidth={1.75} />
                  <span>Tally XML Export</span>
                </Link>
                <Link
                  href="/godown/operations"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-[13px] font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
                  style={{
                    background: "linear-gradient(310deg, #7928ca, #ff0080)",
                  }}
                >
                  <PlusCircle className="h-4 w-4" strokeWidth={1.75} />
                  <span>Carton Kholo / Convert</span>
                </Link>
              </div>
            </div>

            {/* ROW 1: Hero Auto-Convert Card (4 cols) + 4 Sparkline KPI Cards (2 cols each) */}
            <div className="grid grid-cols-12 gap-6">
              {/* Hero Summary Card */}
              <div className="relative col-span-12 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PackageOpen
                        className="h-5 w-5 text-[#7928ca]"
                        strokeWidth={1.75}
                      />
                      <h2 className="text-[16px] font-semibold text-[#474747]">
                        Carton Kholo Engine
                      </h2>
                    </div>
                    <span className="rounded-full bg-[#7928ca]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#7928ca]">
                      Today Live
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#939aa0]">
                    Online orders aur Van marketing ke loose + carton dono Main Godown se fulfil ho rahe hain.
                  </p>

                  <div className="mt-4 flex flex-wrap items-baseline gap-2">
                    <span className="text-[28px] font-bold leading-none tabular-nums text-[#474747]">
                      {autoConvert.totalCartonsOpenedToday}
                    </span>
                    <span className="text-[13px] font-medium text-[#5b6166]">
                      carton auto-open hue
                    </span>
                    <span className="ml-auto text-[13px] font-semibold tabular-nums text-[#0d6efd]">
                      +{autoConvert.totalLooseGeneratedToday.toLocaleString("en-IN")} loose pcs
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#eff1f3]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(8, quotaPct)}%`,
                          background: "linear-gradient(310deg, #7928ca, #ff0080)",
                        }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[12px] text-[#939aa0]">
                      <span>Daily Auto-Convert Buffer</span>
                      <span className="font-semibold tabular-nums text-[#474747]">
                        {quotaPct}% of 200 cap
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <Link
                    href="/godown/operations#auto-convert-report"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-95"
                    style={{
                      background: "linear-gradient(310deg, #00c6fb 0%, #005bea 100%)",
                    }}
                  >
                    <span>View Auto-Converted Report</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>

              {/* KPI 1: Main Godown Stock */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0d6efd]/10 text-[#0d6efd]">
                      <Warehouse className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <span className="rounded-full bg-[#02c27a]/12 px-2 py-0.5 text-[11px] font-semibold text-[#02c27a]">
                      +5.4%
                    </span>
                  </div>
                  <div className="mt-4 text-[24px] font-bold leading-tight tabular-nums text-[#474747]">
                    {godownStock.qty.toLocaleString("en-IN")}
                  </div>
                  <p className="text-[13px] font-medium text-[#5b6166]">
                    Main Godown Pcs
                  </p>
                  <p className="text-[12px] text-[#939aa0]">
                    {godownStock.skuCount} active SKUs
                  </p>
                </div>
                <div className="mt-3 h-12 w-full">
                  <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
                    <defs>
                      <linearGradient id="kpiBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0d6efd" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#0d6efd" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,28 Q15,10 30,22 T60,12 T85,18 L100,6 L100,36 L0,36 Z"
                      fill="url(#kpiBlue)"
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
                      <Store className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <span className="rounded-full bg-[#02c27a]/12 px-2 py-0.5 text-[11px] font-semibold text-[#02c27a]">
                      Walk-In
                    </span>
                  </div>
                  <div className="mt-4 text-[24px] font-bold leading-tight tabular-nums text-[#474747]">
                    {shopStock.qty.toLocaleString("en-IN")}
                  </div>
                  <p className="text-[13px] font-medium text-[#5b6166]">
                    Shop Counter Pcs
                  </p>
                  <p className="text-[12px] text-[#939aa0]">
                    {shopStock.skuCount} retail SKUs
                  </p>
                </div>
                <div className="mt-3 h-12 w-full">
                  <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
                    <defs>
                      <linearGradient id="kpiGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#17ad37" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#98ec2d" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,26 Q20,30 40,15 T75,22 L100,8 L100,36 L0,36 Z"
                      fill="url(#kpiGreen)"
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

              {/* KPI 3: Active Online Orders */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0dcaf0]/15 text-[#0aa2c0]">
                      <ShoppingBag className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <span className="rounded-full bg-[#ffc107]/15 px-2 py-0.5 text-[11px] font-semibold text-[#b38600]">
                      Godown
                    </span>
                  </div>
                  <div className="mt-4 text-[24px] font-bold leading-tight tabular-nums text-[#474747]">
                    {pendingOrdersCount.toLocaleString("en-IN")}
                  </div>
                  <p className="text-[13px] font-medium text-[#5b6166]">
                    Active Online Orders
                  </p>
                  <p className="text-[12px] text-[#939aa0]">
                    100% Godown Fulfilment
                  </p>
                </div>
                <div className="mt-3 h-12 w-full">
                  <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 36">
                    <defs>
                      <linearGradient id="kpiCyan" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#009efd" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#2af598" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,30 Q25,8 50,18 T80,10 L100,14 L100,36 L0,36 Z"
                      fill="url(#kpiCyan)"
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

              {/* KPI 4: Van Dispatches Today */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5 sm:col-span-6 xl:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ffc107]/15 text-[#fd7e14]">
                      <Truck className="h-5 w-5" strokeWidth={1.75} />
                    </div>
                    <span className="rounded-full bg-[#02c27a]/12 px-2 py-0.5 text-[11px] font-semibold text-[#02c27a]">
                      +12.8%
                    </span>
                  </div>
                  <div className="mt-4 text-[24px] font-bold leading-tight tabular-nums text-[#474747]">
                    18 / 20
                  </div>
                  <p className="text-[13px] font-medium text-[#5b6166]">
                    Van Routes Today
                  </p>
                  <p className="text-[12px] text-[#939aa0]">
                    Evening return active
                  </p>
                </div>
                <div className="mt-3 flex h-12 items-end justify-between gap-1.5 pt-2">
                  {[35, 65, 47, 35, 54, 44, 72, 60, 82].map((h, idx) => (
                    <div
                      key={idx}
                      className="w-full rounded-t"
                      style={{
                        height: `${h}%`,
                        background:
                          "linear-gradient(180deg, #fe6225 0%, #ffc107 100%)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* ROW 2: Order & Fulfilment Status Donut (4 cols) + Sales & Stock Movement (8 cols) */}
            <div className="grid grid-cols-12 gap-6">
              {/* Fulfilment Mix Donut */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#474747]">
                      Fulfilment Mix
                    </h2>
                    <Link
                      href="/godown"
                      className="rounded-lg p-1.5 text-[#939aa0] hover:bg-[#f8f9fa] hover:text-[#474747]"
                      aria-label="Godown options"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Link>
                  </div>
                  <p className="text-[12px] text-[#939aa0]">
                    Stock split across Godown cartons, loose buffer &amp; Shop POS
                  </p>

                  <div className="relative my-6 flex items-center justify-center">
                    <svg className="h-52 w-52 -rotate-90" viewBox="0 0 120 120">
                      <defs>
                        <linearGradient id="donutSales" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#ee0979" />
                          <stop offset="100%" stopColor="#ff6a00" />
                        </linearGradient>
                        <linearGradient id="donutProd" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#17ad37" />
                          <stop offset="100%" stopColor="#98ec2d" />
                        </linearGradient>
                        <linearGradient id="donutInc" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#3494e6" />
                          <stop offset="100%" stopColor="#ec6ead" />
                        </linearGradient>
                      </defs>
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
                        stroke="url(#donutSales)"
                        strokeWidth="11"
                        strokeDasharray="289"
                        strokeDashoffset="133"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="transparent"
                        stroke="url(#donutProd)"
                        strokeWidth="11"
                        strokeDasharray="289"
                        strokeDashoffset="208"
                        strokeLinecap="round"
                        transform="rotate(194.4 60 60)"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="transparent"
                        stroke="url(#donutInc)"
                        strokeWidth="11"
                        strokeDasharray="289"
                        strokeDashoffset="237"
                        strokeLinecap="round"
                        transform="rotate(295.2 60 60)"
                      />
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[26px] font-bold text-[#474747] tabular-nums">
                        68%
                      </span>
                      <span className="text-[12px] font-medium text-[#939aa0]">
                        Godown Share
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between rounded-lg bg-[#f8f9fa] px-3 py-2">
                    <span className="flex items-center gap-2 text-[13px] font-medium text-[#474747]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ff6a00]" />
                      Wholesale Cartons
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums text-[#474747]">
                      54%
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#f8f9fa] px-3 py-2">
                    <span className="flex items-center gap-2 text-[13px] font-medium text-[#474747]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#17ad37]" />
                      Godown Loose Buffer
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums text-[#474747]">
                      28%
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#f8f9fa] px-3 py-2">
                    <span className="flex items-center gap-2 text-[13px] font-medium text-[#474747]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#3494e6]" />
                      Shop POS Loose
                    </span>
                    <span className="text-[13px] font-semibold tabular-nums text-[#474747]">
                      18%
                    </span>
                  </div>
                </div>
              </div>

              {/* Sales & Stock Movement Grouped Bar Chart */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-8">
                <div>
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-[17px] font-semibold text-[#474747]">
                        Sales &amp; Stock Movement
                      </h2>
                      <p className="text-[12px] text-[#939aa0]">
                        Monthly inward cartons vs outward route &amp; online dispatches
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-[12px] font-medium text-[#5b6166]">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#ff6a00]" />
                        Sales
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#005bea]" />
                        Dispatches
                      </span>
                    </div>
                  </div>

                  {/* Grouped SVG Bar Chart */}
                  <div className="mt-5 h-[220px] w-full">
                    <svg
                      className="h-full w-full"
                      preserveAspectRatio="none"
                      viewBox="0 0 680 210"
                    >
                      <defs>
                        <linearGradient id="barOrange" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ffd200" />
                          <stop offset="100%" stopColor="#ff6a00" />
                        </linearGradient>
                        <linearGradient id="barBlue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#00c6fb" />
                          <stop offset="100%" stopColor="#005bea" />
                        </linearGradient>
                      </defs>

                      {[30, 75, 120, 165].map((y) => (
                        <line
                          key={y}
                          x1="40"
                          x2="665"
                          y1={y}
                          y2={y}
                          stroke="#dee2e6"
                          strokeDasharray="3 3"
                        />
                      ))}
                      <line x1="40" x2="665" y1="185" y2="185" stroke="#dee2e6" />

                      <text x="32" y="34" textAnchor="end" fontSize="11" fill="#939aa0">
                        60k
                      </text>
                      <text x="32" y="79" textAnchor="end" fontSize="11" fill="#939aa0">
                        40k
                      </text>
                      <text x="32" y="124" textAnchor="end" fontSize="11" fill="#939aa0">
                        20k
                      </text>
                      <text x="32" y="169" textAnchor="end" fontSize="11" fill="#939aa0">
                        10k
                      </text>

                      {MOVEMENT_MONTHS.map((m, i) => {
                        const x = 62 + i * 68;
                        return (
                          <g key={m.month} transform={`translate(${x}, 0)`}>
                            <rect
                              x="0"
                              y={185 - m.inward}
                              width="16"
                              height={m.inward}
                              rx="4"
                              fill="url(#barOrange)"
                            />
                            <rect
                              x="20"
                              y={185 - m.outward}
                              width="16"
                              height={m.outward}
                              rx="4"
                              fill="url(#barBlue)"
                            />
                            <text
                              x="18"
                              y="204"
                              textAnchor="middle"
                              fontSize="11"
                              fill="#939aa0"
                            >
                              {m.month}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* Bottom Summary Strip (Maxton Row 2 style) */}
                <div className="mt-4 flex flex-col items-start justify-around gap-4 rounded-2xl border border-[#dee2e6] p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-4">
                    <svg className="h-16 w-16 -rotate-90" viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="32" fill="none" stroke="#eff1f3" strokeWidth="8" />
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        fill="none"
                        stroke="#0d6efd"
                        strokeWidth="8"
                        strokeDasharray="201"
                        strokeDashoffset="58"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div>
                      <p className="text-[13px] font-semibold text-[#5b6166]">
                        Monthly
                      </p>
                      <p className="text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
                        65,127
                      </p>
                      <p className="text-[12px] text-[#939aa0]">
                        <span className="mr-1.5 font-semibold text-[#02c27a]">
                          +16.5%
                        </span>
                        vs last month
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
                        strokeDashoffset="42"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div>
                      <p className="text-[13px] font-semibold text-[#5b6166]">
                        Yearly
                      </p>
                      <p className="text-[22px] font-bold leading-tight tabular-nums text-[#474747]">
                        984,246
                      </p>
                      <p className="text-[12px] text-[#939aa0]">
                        <span className="mr-1.5 font-semibold text-[#02c27a]">
                          +24.9%
                        </span>
                        annualized volume
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ROW 3: 3-Column Operations Insights */}
            <div className="grid grid-cols-12 gap-6">
              {/* Column 1: Department Operations Quick-Launch */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 md:col-span-6 xl:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#474747]">
                      Department Portals
                    </h2>
                    <Zap className="h-4 w-4 text-[#0d6efd]" strokeWidth={1.75} />
                  </div>
                  <p className="text-[12px] text-[#939aa0]">
                    Instant lane transition for operations &amp; dispatch staff
                  </p>

                  <div className="mt-4 flex flex-col gap-2.5">
                    {QUICK_LAUNCH_MODULES.map((mod) => {
                      const Icon = mod.icon;
                      return (
                        <Link
                          key={mod.href}
                          href={mod.href}
                          className="group flex items-center justify-between rounded-xl border border-[#dee2e6]/70 bg-[#f8f9fa] p-3 transition-colors hover:border-[#0d6efd]/40 hover:bg-white"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#dee2e6] bg-white">
                              <Icon
                                className={`h-5 w-5 ${mod.iconColor}`}
                                strokeWidth={1.75}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-semibold text-[#474747] group-hover:text-[#0d6efd]">
                                {mod.title}
                              </p>
                              <p className="truncate text-[12px] text-[#939aa0]">
                                {mod.subtitle}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`ml-2 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${mod.badgeTone}`}
                          >
                            {mod.badge}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#dee2e6] pt-3 text-[12px] text-[#939aa0]">
                  <span>All portals protected by Staff SSO</span>
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                </div>
              </div>

              {/* Column 2: Fast-Moving Wholesale SKUs */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 md:col-span-6 xl:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#474747]">
                      Fast-Moving SKUs
                    </h2>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#939aa0]">
                      Today&apos;s Velocity
                    </span>
                  </div>
                  <p className="text-[12px] text-[#939aa0]">
                    High-frequency wholesale commodities &amp; threshold alerts
                  </p>

                  <div className="mt-4 flex flex-col gap-2.5">
                    {FAST_MOVING_SKUS.map((sku) => (
                      <div
                        key={sku.sku}
                        className={`flex items-center justify-between rounded-xl border p-3 ${
                          sku.low
                            ? "border-[#fc185a]/30 bg-[#fc185a]/5"
                            : "border-[#dee2e6]/70 bg-[#f8f9fa]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`truncate text-[13px] font-semibold ${
                              sku.low ? "text-[#fc185a]" : "text-[#474747]"
                            }`}
                          >
                            {sku.name}
                          </p>
                          <p className="text-[12px] text-[#939aa0]">
                            SKU: {sku.sku}
                          </p>
                        </div>
                        <div className="ml-3 shrink-0 text-right">
                          <p
                            className={`text-[13px] font-bold tabular-nums ${
                              sku.low ? "text-[#fc185a]" : "text-[#474747]"
                            }`}
                          >
                            {sku.qty}
                          </p>
                          <p className={`text-[11px] font-semibold ${sku.statusTone}`}>
                            {sku.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#dee2e6] pt-3">
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#0d6efd] hover:underline"
                  >
                    <span>Manage Master Catalog</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Column 3: Top Van Drivers & Salesmen */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#474747]">
                      Van Sales Leaderboard
                    </h2>
                    <span className="rounded-full bg-[#0d6efd]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#0d6efd]">
                      Shift Ranking
                    </span>
                  </div>
                  <p className="text-[12px] text-[#939aa0]">
                    Route performance, spot cash collected &amp; drop completion
                  </p>

                  <div className="mt-4 flex flex-col gap-2">
                    {VAN_LEADERBOARD.map((driver) => (
                      <div
                        key={driver.initials}
                        className="flex items-center justify-between rounded-xl p-2.5 transition-colors hover:bg-[#f8f9fa]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${driver.avatarBg}`}
                          >
                            {driver.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[13px] font-semibold text-[#474747]">
                                {driver.name}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#5b6166]">
                                <Star className="h-3 w-3 fill-[#ffc107] text-[#ffc107]" />
                                {driver.rating}
                              </span>
                            </div>
                            <p className="truncate text-[12px] text-[#939aa0]">
                              {driver.route}
                            </p>
                          </div>
                        </div>
                        <div className="ml-2 shrink-0 text-right">
                          <p className="text-[13px] font-bold tabular-nums text-[#474747]">
                            {driver.amount}
                          </p>
                          <p className="text-[11px] font-semibold text-[#0d6efd]">
                            {driver.drops}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#dee2e6] pt-3">
                  <span className="text-[12px] text-[#939aa0]">
                    Reconcile morning load sheets
                  </span>
                  <Link
                    href="/godown/van-issues"
                    className="text-[13px] font-semibold text-[#0d6efd] hover:underline"
                  >
                    Van Issue Report
                  </Link>
                </div>
              </div>
            </div>

            {/* ROW 4: Recent Fulfillment Ledger (6 cols) + Stacked Dual Metrics (3 cols) + Monthly Target (3 cols) */}
            <div className="grid grid-cols-12 gap-6">
              {/* Recent Fulfillment Ledger Table */}
              <div className="col-span-12 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#dee2e6] bg-white p-6 xl:col-span-6">
                <div>
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-[17px] font-semibold text-[#474747]">
                        Recent Fulfillment Ledger
                      </h2>
                      <p className="text-[12px] text-[#939aa0]">
                        Live orders &amp; Carton Kholo auto-conversions
                      </p>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg bg-[#eff1f3] p-1 text-[12px]">
                      {(
                        [
                          { id: "ALL", label: "All" },
                          { id: "CARTON", label: "Carton Kholo" },
                          { id: "ORDERS", label: "Online Orders" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setLedgerFilter(tab.id)}
                          className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                            ledgerFilter === tab.id
                              ? "bg-white text-[#474747] shadow-xs"
                              : "text-[#5b6166] hover:text-[#474747]"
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
                        <tr className="border-b border-[#dee2e6] bg-[#eff1f3] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#474747]">
                          <th className="rounded-l-lg px-3 py-2.5">Ref ID</th>
                          <th className="px-3 py-2.5">Entity / Channel</th>
                          <th className="px-3 py-2.5">Status</th>
                          <th className="rounded-r-lg px-3 py-2.5 text-right">
                            Value / Qty
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#dee2e6] text-[13px] text-[#5b6166]">
                        {ledgerRows.length > 0 ? (
                          ledgerRows.map((row) => (
                            <tr
                              key={row.id}
                              className="transition-colors hover:bg-[#f8f9fa]"
                            >
                              <td className="px-3 py-3 font-semibold text-[#0d6efd]">
                                #{row.orderNumber}
                                <span className="block text-[11px] font-normal text-[#939aa0]">
                                  {row.createdAtLabel}
                                </span>
                              </td>
                              <td className="px-3 py-3">
                                <span className="block font-medium text-[#474747]">
                                  {row.customerName}
                                </span>
                                <span className="text-[11px] text-[#939aa0]">
                                  {row.channel}
                                </span>
                              </td>
                              <td className="px-3 py-3">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusPill(
                                    row.status
                                  )}`}
                                >
                                  {row.status}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#474747]">
                                {row.status === "AUTO-CONV"
                                  ? `${row.totalAmount} ctn → ${row.itemCount} pcs`
                                  : `₹${row.totalAmount.toLocaleString("en-IN")}`}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={4}
                              className="px-3 py-8 text-center text-[13px] text-[#939aa0]"
                            >
                              No recent ledger entries recorded today.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#dee2e6] pt-3 text-[12px] text-[#939aa0]">
                  <span>Showing latest {ledgerRows.length} entries</span>
                  <Link
                    href="/admin/orders"
                    className="inline-flex items-center gap-1 font-semibold text-[#0d6efd] hover:underline"
                  >
                    <span>View All Orders</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Stacked Dual Metrics (3 cols) */}
              <div className="col-span-12 flex flex-col gap-6 md:col-span-6 xl:col-span-3">
                {/* Top Card: Day Dispatch Progress */}
                <div className="flex flex-1 flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold uppercase tracking-wider text-[#939aa0]">
                        Day Dispatch Progress
                      </span>
                      <span className="text-[13px] font-bold tabular-nums text-[#0d6efd]">
                        88%
                      </span>
                    </div>
                    <div className="mt-2 text-[22px] font-bold tabular-nums text-[#474747]">
                      ₹8,42,100
                    </div>
                    <p className="text-[12px] text-[#939aa0]">
                      Target: ₹9.50L by 8:00 PM
                    </p>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#eff1f3]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: "88%",
                          background: "linear-gradient(310deg, #ee0979, #ff6a00)",
                        }}
                      />
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#dee2e6] pt-3 text-[12px]">
                    <div>
                      <span className="block text-[#939aa0]">Van Sale</span>
                      <span className="font-semibold tabular-nums text-[#474747]">
                        54%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#939aa0]">Direct B2B</span>
                      <span className="font-semibold tabular-nums text-[#474747]">
                        32%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#939aa0]">Delivery</span>
                      <span className="font-semibold tabular-nums text-[#474747]">
                        14%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Card: Weekly Velocity */}
                <div className="flex flex-1 flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold uppercase tracking-wider text-[#939aa0]">
                        Weekly Velocity
                      </span>
                      <span className="rounded-full bg-[#02c27a]/12 px-2 py-0.5 text-[11px] font-semibold text-[#02c27a]">
                        +18.4%
                      </span>
                    </div>
                    <div className="mt-2 text-[22px] font-bold tabular-nums text-[#474747]">
                      ₹38.4 Lakhs
                    </div>
                    <p className="text-[12px] text-[#939aa0]">
                      7-day rolling dispatch value
                    </p>
                  </div>
                  <div className="mt-4 flex h-14 items-end justify-between gap-1.5">
                    {[45, 60, 55, 70, 85, 92, 68].map((h, i) => (
                      <div
                        key={i}
                        className="w-full rounded-t"
                        style={{
                          height: `${h}%`,
                          background:
                            "linear-gradient(180deg, #ff0080 0%, #7928ca 100%)",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Monthly Target Radial Gauge (3 cols) */}
              <div className="col-span-12 flex flex-col justify-between rounded-2xl border border-[#dee2e6] bg-white p-6 md:col-span-6 xl:col-span-3">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-[17px] font-semibold text-[#474747]">
                      Monthly Target
                    </h2>
                    <span className="rounded-full bg-[#7928ca]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#7928ca]">
                      78% Pace
                    </span>
                  </div>
                  <p className="text-[12px] text-[#939aa0]">
                    Wholesale &amp; retail revenue quota
                  </p>

                  <div className="relative my-5 flex items-center justify-center">
                    <svg className="h-44 w-44 -rotate-90" viewBox="0 0 100 100">
                      <defs>
                        <linearGradient id="radialTarget" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#005bea" />
                          <stop offset="100%" stopColor="#98ec2d" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        stroke="#eff1f3"
                        strokeWidth="9"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        stroke="url(#radialTarget)"
                        strokeWidth="9"
                        strokeDasharray="251.2"
                        strokeDashoffset="55.2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[24px] font-bold tabular-nums text-[#474747]">
                        78%
                      </span>
                      <span className="text-[11px] font-medium uppercase text-[#939aa0]">
                        Achieved
                      </span>
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="text-[16px] font-bold tabular-nums text-[#474747]">
                      ₹1.40 Cr / ₹1.80 Cr
                    </p>
                    <p className="mt-1 text-[12px] text-[#939aa0]">
                      All GST, daybook &amp; Tally reports synced
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <Link
                    href="/admin/reports"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-95"
                    style={{
                      background: "linear-gradient(310deg, #17ad37, #98ec2d)",
                    }}
                  >
                    <Receipt className="h-4 w-4" strokeWidth={1.75} />
                    <span>Open GST &amp; Tally Reports</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Fixed Bottom Footer */}
        <footer
          className={`fixed bottom-0 right-0 left-0 z-30 border-t border-[#dee2e6] bg-white px-6 py-3 text-center text-[12px] text-[#939aa0] transition-all duration-300 ease-out ${
            sidebarCollapsed ? "xl:left-[70px]" : "xl:left-[260px]"
          }`}
        >
          Copyright © {new Date().getFullYear()} JMD Cart Management (management.jmdcart.com). All rights reserved.
        </footer>
      </div>
    </div>
  );
}
