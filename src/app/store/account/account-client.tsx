"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MoreVertical,
  HelpCircle,
  ChevronRight,
  MapPin,
  CreditCard,
  RotateCcw,
  Wallet,
  FileText,
  Building2,
  GraduationCap,
  Bookmark,
  Award,
  Package,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { qcColors, qcRadii, qcTypography } from "@/design-system/video-tokens";
import { BrandLogo } from "@/components/qcommerce";
import type { OrderSummary } from "@/modules/order/order.types";

interface AccountClientProps {
  user: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
  };
  initialAddresses?: unknown[];
  initialOrders: OrderSummary[];
  initialWishlistItems?: unknown[];
  cartCount?: number;
  cartTotalRupees?: number;
  wishlistCount?: number;
  categories?: unknown[];
  initialTab?: string;
}

export function AccountClient({ user, initialOrders }: AccountClientProps) {
  const router = useRouter();
  const [membershipOpen, setMembershipOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleLogout = async () => {
    await fetch("/api/store/v1/auth/logout", { method: "POST" });
    router.push("/store/auth/login");
    router.refresh();
  };

  return (
    <div
      className="min-h-screen max-w-[480px] mx-auto pb-10"
      style={{
        backgroundColor: "#F6F6FA",
        color: qcColors.text1,
        fontFamily: qcTypography.fontFamily,
      }}
    >
      {/* Lavender -> Ice Gradient Header Block (bottom radius 28px) */}
      <header
        className="px-4 pt-3 pb-6 space-y-4"
        style={{
          background: `linear-gradient(180deg, ${qcColors.headerLavender} 0%, ${qcColors.headerIce} 100%)`,
          borderBottomLeftRadius: qcRadii.sheetLarge,
          borderBottomRightRadius: qcRadii.sheetLarge,
        }}
      >
        <div className="flex items-center justify-between">
          <Link
            href="/store"
            aria-label="Back to home"
            className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div className="flex items-center gap-2">
            <a
              href="tel:+916278223400"
              className="px-3.5 py-1.5 rounded-full bg-white text-[12px] font-bold flex items-center gap-1.5 border"
              style={{ borderColor: qcColors.border }}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Help</span>
            </a>
            <button
              type="button"
              aria-label="Account menu"
              onClick={handleLogout}
              className="w-10 h-10 rounded-full bg-white/80 flex items-center justify-center"
              title="Sign Out"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <p
            className="text-[11px] font-extrabold uppercase tracking-wider mb-1"
            style={{ color: qcColors.indigoInk }}
          >
            ACCOUNT
          </p>
          <h1 className="text-[20px] leading-[26px] font-bold">{user.name}</h1>
          <p className="text-[12px] font-medium mt-0.5" style={{ color: qcColors.text2 }}>
            {user.phone}
            {user.email ? ` • ${user.email}` : ""}
          </p>
        </div>
      </header>

      <main className="px-4 -mt-3 space-y-4">
        {/* Membership Card */}
        <div
          className="bg-white border p-4 space-y-2"
          style={{ borderColor: qcColors.border, borderRadius: qcRadii.tile }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrandLogo variant="full" size="sm" />
              <span
                className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded"
                style={{
                  backgroundColor: qcColors.amberBadgeBg,
                  color: qcColors.amberBadgeText,
                }}
              >
                EXPIRED
              </span>
            </div>
            <button
              type="button"
              aria-label="Toggle membership details"
              onClick={() => setMembershipOpen((v) => !v)}
              className="p-1"
            >
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  membershipOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          <p className="text-[14px] font-bold">₹252 saved with previous plan</p>
          <p className="text-[12px]" style={{ color: qcColors.text2 }}>
            Renew now to unlock exclusive benefits &amp; zero delivery fee
          </p>

          {membershipOpen && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => showToast("JMD Pass renewal is coming soon!")}
                className="w-full h-10 rounded-xl text-[12px] font-bold text-white"
                style={{ backgroundColor: qcColors.primaryBlue }}
              >
                Renew JMD Pass
              </button>
            </div>
          )}
        </div>

        {/* 4 Equal Outlined Tiles */}
        <div className="grid grid-cols-4 gap-2">
          {[
            {
              label: "Saved Address",
              icon: MapPin,
              onClick: () => router.push("/store/location"),
            },
            {
              label: "Payment Modes",
              icon: CreditCard,
              onClick: () => router.push("/store/checkout"),
            },
            {
              label: "My Refunds",
              icon: RotateCcw,
              onClick: () => showToast("No active refund requests."),
            },
            {
              label: "JMD Cart Money",
              icon: Wallet,
              onClick: () => showToast("JMD Cart Money balance: ₹0"),
            },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={tile.onClick}
                className="bg-white border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center min-h-[82px]"
                style={{ borderColor: qcColors.border, borderRadius: qcRadii.tile }}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} style={{ color: qcColors.text1 }} />
                <span className="text-[10px] leading-[12px] font-semibold">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* List Card with Leading Line Icons + Dividers */}
        <div
          className="bg-white border overflow-hidden"
          style={{ borderColor: qcColors.border, borderRadius: qcRadii.tile }}
        >
          {[
            { label: "Credit Card", icon: CreditCard, href: null },
            { label: "Account Statements", icon: FileText, href: null },
            { label: "Corporate Rewards", icon: Building2, href: null },
            { label: "Student Rewards", icon: GraduationCap, href: null },
            { label: "Saved by me", icon: Bookmark, href: "/store/wishlist" },
            { label: "Partner Rewards", icon: Award, href: null },
          ].map((row) => {
            const Icon = row.icon;
            const content = (
              <div
                className="px-4 py-3.5 flex items-center justify-between border-b last:border-b-0"
                style={{ borderColor: qcColors.border }}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4" strokeWidth={1.5} style={{ color: qcColors.text2 }} />
                  <span className="text-[13px] font-semibold">{row.label}</span>
                </div>
                <ChevronRight className="w-4 h-4" style={{ color: qcColors.text2 }} />
              </div>
            );

            return row.href ? (
              <Link key={row.label} href={row.href} className="block hover:bg-gray-50">
                {content}
              </Link>
            ) : (
              <button
                key={row.label}
                type="button"
                onClick={() => showToast(`${row.label} — no active items`)}
                className="w-full text-left hover:bg-gray-50"
              >
                {content}
              </button>
            );
          })}
        </div>

        {/* App Update Available Card */}
        <div
          className="bg-white border p-4 flex items-center justify-between gap-3"
          style={{ borderColor: qcColors.border, borderRadius: qcRadii.tile }}
        >
          <div>
            <p className="text-[13px] font-bold">App update available</p>
            <p className="text-[11px]" style={{ color: qcColors.text2 }}>
              App version 2.4.0
            </p>
          </div>
          <button
            type="button"
            onClick={() => showToast("You are on the latest web build!")}
            className="px-4 py-2 rounded-xl text-[12px] font-bold text-white"
            style={{ backgroundColor: qcColors.primaryBlue }}
          >
            Update
          </button>
        </div>

        {/* PAST ORDERS */}
        <section className="space-y-2.5 pt-1">
          <h2
            className="text-[11px] font-bold uppercase tracking-wider px-1"
            style={{ color: qcColors.text2 }}
          >
            PAST ORDERS
          </h2>

          {initialOrders.length === 0 ? (
            <div
              className="bg-white border p-6 text-center space-y-2"
              style={{ borderColor: qcColors.border, borderRadius: qcRadii.tile }}
            >
              <Package className="w-7 h-7 mx-auto" style={{ color: qcColors.text2 }} />
              <p className="text-[14px] font-bold">No past orders yet</p>
              <p className="text-[12px]" style={{ color: qcColors.text2 }}>
                Your delivered &amp; active grocery orders will appear here.
              </p>
              <Link
                href="/store"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-[12px] font-bold text-white mt-1"
                style={{ backgroundColor: qcColors.primaryBlue }}
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {initialOrders.map((ord) => (
                <Link
                  key={ord.id}
                  href={`/store/orders/${ord.id}`}
                  className="block bg-white border p-3.5 space-y-1.5"
                  style={{ borderColor: qcColors.border, borderRadius: qcRadii.tile }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-extrabold">#{ord.orderNumber}</span>
                    <span
                      className="px-2 py-0.5 text-[10px] font-bold rounded-full"
                      style={{
                        backgroundColor: qcColors.chipBg,
                        color: qcColors.primaryBlue,
                      }}
                    >
                      {ord.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px]" style={{ color: qcColors.text2 }}>
                    <span>
                      {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="font-bold" style={{ color: qcColors.text1 }}>
                      ₹{(ord.totalPaise / 100).toFixed(0)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3 bg-white border rounded-2xl text-[13px] font-bold flex items-center justify-center gap-2"
          style={{ borderColor: qcColors.border, color: qcColors.dangerRed }}
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-[12px] font-bold text-white shadow-lg"
          style={{ backgroundColor: qcColors.text1 }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
