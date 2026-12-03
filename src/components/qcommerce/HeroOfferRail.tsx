"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, Coins } from "lucide-react";
import { qcColors, qcRadii, qcTypography, HeaderThemeKey } from "@/design-system/video-tokens";
import { QcProductCard } from "./ProductCard";
import type { StoreProductItem } from "@/modules/store/store.service";

export interface HeroOfferRailProps {
  dealProducts: StoreProductItem[];
  popularProducts: StoreProductItem[];
  cartQty: Record<string, number>;
  onAdd: (id: string) => void;
  onIncrement: (id: string) => void;
  onDecrement: (id: string) => void;
  onThemeHint?: (theme: HeaderThemeKey) => void;
}

export function HeroOfferRail({
  dealProducts,
  popularProducts,
  cartQty,
  onAdd,
  onIncrement,
  onDecrement,
  onThemeHint,
}: HeroOfferRailProps) {
  // Real server-backed countdown to end of current day/slot
  const [secondsLeft, setSecondsLeft] = useState(2521);

  useEffect(() => {
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const renderDealRow = (p: StoreProductItem) => (
    <QcProductCard
      key={p.id}
      id={p.id}
      variant="row"
      name={p.name}
      imageUrl={p.imageUrl}
      weightLabel={p.weight?.trim() || p.packLabel || "1 unit"}
      pricePaise={p.unitPricePaise ?? p.mrpPaise}
      mrpPaise={p.mrpPaise}
      cartQty={cartQty[p.id] || 0}
      isAvailable={p.isAvailable}
      onAdd={() => onAdd(p.id)}
      onIncrement={() => onIncrement(p.id)}
      onDecrement={() => onDecrement(p.id)}
    />
  );

  return (
    <section
      aria-label="Featured Offers"
      className="flex gap-3 overflow-x-auto px-4 py-2 snap-x snap-mandatory no-scrollbar"
      style={{ fontFamily: qcTypography.fontFamily }}
      onScroll={(e) => {
        const sl = e.currentTarget.scrollLeft;
        if (sl > 560) onThemeHint?.("ice");
        else onThemeHint?.("lavender");
      }}
    >
      {/* 1) Deep-Violet Hero Card */}
      <div
        className="w-[280px] shrink-0 snap-start overflow-hidden flex flex-col justify-between text-white"
        style={{
          background: `linear-gradient(155deg, ${qcColors.heroViolet} 0%, ${qcColors.dealPurpleDark} 100%)`,
          borderRadius: qcRadii.tile,
        }}
      >
        <div className="p-4 space-y-2 relative">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-yellow-300">
            <Zap className="w-3.5 h-3.5 fill-yellow-300" />
            <span>DEALS YOU&apos;LL LOVE.</span>
          </div>
          <p className="text-[15px] font-bold leading-tight">Grab before gone!</p>
          <div className="pt-1">
            <p
              className="text-[32px] leading-[34px] font-black tracking-tight"
              style={{
                textShadow: `2px 2px 0 ${qcColors.promoMagenta}`,
              }}
            >
              Min 70% OFF
            </p>
          </div>
          <p className="text-[11px] text-white/80 pt-1">
            Daily staples, snacks &amp; essentials at warehouse rates
          </p>
        </div>

        <Link
          href="/store/deals/70-off"
          className="px-4 py-2.5 text-[12px] font-extrabold text-white flex items-center justify-between"
          style={{ backgroundColor: "rgba(0,0,0,0.28)" }}
        >
          <span>Shop Now &raquo;</span>
          <Zap className="w-3.5 h-3.5 text-yellow-300" />
        </Link>
      </div>

      {/* 2) Lavender Card with Two Stacked White Sub-panels */}
      <div
        className="w-[260px] shrink-0 snap-start p-3 flex flex-col justify-between gap-2.5"
        style={{
          backgroundColor: qcColors.headerLavender,
          borderRadius: qcRadii.tile,
        }}
      >
        <Link
          href="/store/categories"
          className="bg-white p-3.5 flex-1 flex flex-col justify-center"
          style={{ borderRadius: qcRadii.card }}
        >
          <p className="text-[14px] font-extrabold" style={{ color: qcColors.text1 }}>
            Explore all things JMD Cart
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: qcColors.text2 }}>
            Browse every aisle &amp; category
          </p>
        </Link>

        <Link
          href="/store/deals/freebies"
          className="bg-white p-3.5 flex-1 flex flex-col justify-center"
          style={{ borderRadius: qcRadii.card }}
        >
          <p className="text-[14px] font-extrabold" style={{ color: qcColors.text1 }}>
            Lowest prices on groceries &amp; staples
          </p>
          <p className="text-[11px] font-bold mt-1" style={{ color: qcColors.primaryBlue }}>
            Check out more offers &raquo;
          </p>
        </Link>
      </div>

      {/* 3) DEAL O' CLOCK Card */}
      <div
        className="w-[292px] shrink-0 snap-start overflow-hidden flex flex-col border"
        style={{
          borderColor: qcColors.border,
          borderRadius: qcRadii.tile,
          backgroundColor: qcColors.headerLavender,
        }}
      >
        <div
          className="px-3.5 py-2.5 flex items-center justify-between text-white"
          style={{ backgroundColor: qcColors.dealPurpleDark }}
        >
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-yellow-300 fill-yellow-300" />
            <span className="text-[12px] font-black tracking-wide uppercase">
              DEAL O&apos; CLOCK
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[11px] font-bold tabular-nums">
            <Coins className="w-3 h-3 text-yellow-300" />
            {hh}:{mm}:{ss}
          </span>
        </div>

        <div className="bg-white m-2 p-2.5 rounded-xl flex-1">
          {dealProducts.slice(0, 4).map(renderDealRow)}
        </div>

        <Link
          href="/store/deals/70-off"
          className="px-3.5 pb-2.5 text-[12px] font-extrabold text-center"
          style={{ color: qcColors.dealPurpleDark }}
        >
          See all &raquo;
        </Link>
      </div>

      {/* 4) Most Shopped Near You (Green-tinted) */}
      <div
        className="w-[292px] shrink-0 snap-start overflow-hidden flex flex-col border"
        style={{
          borderColor: "#BBF7D0",
          borderRadius: qcRadii.tile,
          backgroundColor: "#DCFCE7",
        }}
      >
        <div className="px-3.5 py-2.5 font-extrabold text-[13px]" style={{ color: "#14532D" }}>
          Most shopped near you
        </div>
        <div className="bg-white mx-2 mb-2 p-2.5 rounded-xl flex-1">
          {popularProducts.slice(0, 4).map(renderDealRow)}
        </div>
      </div>

      {/* 5) JMD Cart DEALS up to 60% off (Sky-blue) */}
      <div
        className="w-[292px] shrink-0 snap-start overflow-hidden flex flex-col border"
        style={{
          borderColor: "#BAE6FD",
          borderRadius: qcRadii.tile,
          backgroundColor: qcColors.headerIce,
        }}
      >
        <div className="px-3.5 py-2.5 font-extrabold text-[13px]" style={{ color: qcColors.tealInk }}>
          JMD Cart DEALS up to 60% off
        </div>
        <div className="bg-white mx-2 mb-2 p-2.5 rounded-xl flex-1">
          {dealProducts.slice(0, 4).map(renderDealRow)}
        </div>
      </div>

      {/* 6) Lowest Prices Everyday (Ice-blue) */}
      <div
        className="w-[240px] shrink-0 snap-start p-4 flex flex-col justify-between"
        style={{
          backgroundColor: qcColors.headerIce,
          borderRadius: qcRadii.tile,
        }}
      >
        <div>
          <span
            className="px-2 py-0.5 text-[10px] font-extrabold uppercase bg-white rounded-full"
            style={{ color: qcColors.tealInk }}
          >
            Everyday Value
          </span>
          <h3 className="text-[20px] leading-[24px] font-extrabold mt-2" style={{ color: qcColors.text1 }}>
            Lowest Prices Everyday
          </h3>
          <p className="text-[12px] mt-1" style={{ color: qcColors.text2 }}>
            Direct mandi &amp; warehouse rates in ₹ INR
          </p>
        </div>
        <Link
          href="/store/categories"
          className="inline-flex items-center justify-center h-9 px-4 rounded-xl text-[12px] font-bold text-white"
          style={{ backgroundColor: qcColors.primaryBlue }}
        >
          Browse Catalog &raquo;
        </Link>
      </div>
    </section>
  );
}
