"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShoppingBasket,
  LayoutGrid,
  Tag,
  BadgePercent,
  Sparkles,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";
import { motion } from "framer-motion";
import { qcColors, qcRadii, qcShadows, qcTypography } from "@/design-system/video-tokens";

export interface BottomStackProps {
  cartTotalPaise?: number;
  cartTotalPieces?: number;
  freeDeliveryThresholdPaise?: number;
  showFloatingCart?: boolean;
}

export function BottomStack({
  cartTotalPaise = 0,
  cartTotalPieces = 0,
  freeDeliveryThresholdPaise = 19900,
  showFloatingCart = true,
}: BottomStackProps) {
  const pathname = usePathname();
  const remainingPaise = Math.max(0, freeDeliveryThresholdPaise - cartTotalPaise);
  const freeUnlocked = cartTotalPaise >= freeDeliveryThresholdPaise;

  const deliveryStripText =
    cartTotalPieces > 0
      ? freeUnlocked
        ? "FREE DELIVERY unlocked on this order!"
        : `Add ₹${Math.ceil(remainingPaise / 100)} more for FREE DELIVERY above ₹${Math.round(
            freeDeliveryThresholdPaise / 100
          )}`
      : `FREE DELIVERY on orders above ₹${Math.round(freeDeliveryThresholdPaise / 100)}`;

  const navItems = [
    {
      href: "/store",
      label: "Home",
      icon: ShoppingBasket,
      active: pathname === "/store" || pathname === "/",
      badge: null,
    },
    {
      href: "/store/categories",
      label: "Categories",
      icon: LayoutGrid,
      active: pathname.startsWith("/store/categories"),
      badge: null,
    },
    {
      href: "/store/deals/freebies",
      label: "Freebie Junction",
      icon: Tag,
      active: pathname.startsWith("/store/deals/freebies"),
      badge: "LIVE",
    },
    {
      href: "/store/deals/70-off",
      label: "Min 70% off",
      icon: BadgePercent,
      active: pathname.startsWith("/store/deals/70-off"),
      badge: "LIVE",
    },
  ];

  return (
    <div
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40"
      style={{ fontFamily: qcTypography.fontFamily }}
    >
      {/* Floating Cart Bar when items > 0 */}
      {showFloatingCart && cartTotalPieces > 0 && (
        <div className="px-3 pb-2">
          <Link
            href="/store/cart"
            className="w-full min-h-[48px] px-4 flex items-center justify-between text-white transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: qcColors.primaryBlue,
              borderRadius: qcRadii.card,
              boxShadow: qcShadows.floating,
            }}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <p className="text-[12px] font-bold">
                  {cartTotalPieces} {cartTotalPieces === 1 ? "item" : "items"} • ₹
                  {(cartTotalPaise / 100).toFixed(cartTotalPaise % 100 === 0 ? 0 : 2)}
                </p>
                <p className="text-[10px] text-white/80">Tap to view bag</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[13px] font-extrabold">
              View Cart <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      )}

      {/* (a) Mint Delivery Strip */}
      <div
        className="px-3 py-1.5 text-center text-[11px] font-bold tracking-tight"
        style={{
          background: `linear-gradient(180deg, ${qcColors.deliveryStripMint} 0%, #FFFFFF 100%)`,
          color: qcColors.starGreen,
          borderTopLeftRadius: "14px",
          borderTopRightRadius: "14px",
          borderTop: `1px solid #C6F6E5`,
        }}
      >
        {deliveryStripText}
      </div>

      {/* (b) 5-Slot Bottom Navigation */}
      <nav
        aria-label="Primary Navigation"
        className="grid grid-cols-5 items-end bg-white border-t px-1 pt-1.5 pb-2"
        style={{
          borderColor: qcColors.border,
          boxShadow: "0 -2px 10px rgba(0,0,0,0.04)",
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-center"
              style={{
                color: item.active ? qcColors.primaryBlue : qcColors.text2,
              }}
            >
              {item.badge && (
                <span
                  className="absolute -top-1 right-2 px-1 py-[1px] text-[8px] font-extrabold text-white rounded"
                  style={{ backgroundColor: qcColors.dangerRed }}
                >
                  {item.badge}
                </span>
              )}
              <Icon
                className="w-5 h-5"
                strokeWidth={item.active ? 2.2 : 1.5}
              />
              <span
                className={`text-[10px] leading-[12px] line-clamp-1 ${
                  item.active ? "font-bold" : "font-medium"
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}

        {/* Slot 5: Green Hanging-Ribbon Sponsor / Partner Ad Tag with subtle sway */}
        <Link
          href="/store/deals/70-off"
          className="relative flex flex-col items-center justify-center min-h-[44px]"
          aria-label="JMD Partner Specials"
        >
          <motion.div
            animate={{ rotate: [-2.5, 2.5, -2.5] }}
            transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
            style={{ transformOrigin: "top center" }}
            className="-mt-4 px-2 py-1.5 rounded-b-xl rounded-t-sm shadow-sm flex flex-col items-center text-white"
          >
            <div
              className="px-2 py-1.5 rounded-b-xl rounded-t-sm flex flex-col items-center justify-center"
              style={{
                background: `linear-gradient(180deg, ${qcColors.successGreen} 0%, #0D7A52 100%)`,
              }}
            >
              <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
              <span className="text-[8px] font-extrabold uppercase leading-tight mt-0.5">
                Partner
              </span>
            </div>
          </motion.div>
        </Link>
      </nav>
    </div>
  );
}
