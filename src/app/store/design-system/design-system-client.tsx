"use client";

import React, { useState } from "react";
import { ArrowRight, Package, Truck, ShoppingBag } from "lucide-react";
import { jmdColors, jmdTypography } from "@/design-system/tokens";
import {
  PrimaryButton,
  SegmentedToggle,
  FulfillmentMode,
  SearchBar,
  BannerCarousel,
  CategoryChip,
  ProductCard,
  QuantityStepper,
  StatusTimeline,
  RiderCard,
  InfoChip,
  JmdBrandLogo,
} from "@/components/design-system";

export function DesignSystemGalleryClient() {
  const [mode, setMode] = useState<FulfillmentMode>("delivery");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("veg");
  const [qty, setQty] = useState(2);

  return (
    <div
      className="min-h-screen max-w-[430px] mx-auto px-4 py-6 space-y-8"
      style={{
        backgroundColor: jmdColors.white,
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      <header className="flex items-center justify-between border-b pb-4" style={{ borderColor: jmdColors.borderSubtle }}>
        <JmdBrandLogo size="md" />
        <InfoChip label="P1 Gallery" />
      </header>

      {/* Color Swatches */}
      <section className="space-y-3">
        <h2 className="text-[14px] font-extrabold uppercase tracking-wider">Colors</h2>
        <div className="grid grid-cols-4 gap-2 text-[11px] font-semibold">
          {[
            { name: "Black", hex: jmdColors.primaryBlack, dark: true },
            { name: "Grey", hex: jmdColors.surfaceGrey, dark: false },
            { name: "Discount", hex: jmdColors.discountBadgeBg, dark: false },
            { name: "Popular", hex: jmdColors.popularBadgeBg, dark: false },
          ].map((c) => (
            <div key={c.name} className="space-y-1">
              <div
                className="h-12 rounded-xl border flex items-end p-1.5"
                style={{
                  backgroundColor: c.hex,
                  borderColor: jmdColors.borderSubtle,
                  color: c.dark ? jmdColors.white : jmdColors.textPrimary,
                }}
              >
                {c.hex}
              </div>
              <span>{c.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SegmentedToggle + SearchBar */}
      <section className="space-y-3 p-4 rounded-2xl" style={{ backgroundColor: jmdColors.primaryBlack }}>
        <p className="text-[12px] font-bold text-white/70 uppercase">Header Controls</p>
        <SegmentedToggle value={mode} onChange={setMode} />
        <SearchBar value={query} onChange={setQuery} />
      </section>

      {/* BannerCarousel */}
      <section className="space-y-2">
        <h2 className="text-[14px] font-extrabold uppercase tracking-wider">BannerCarousel</h2>
        <BannerCarousel
          slides={[
            {
              id: "1",
              title: "10 Minute Delivery",
              subtitle: "Get groceries from stores near you",
              ctaLabel: "Order Now",
            },
            {
              id: "2",
              title: "Fresh Staples Daily",
              subtitle: "Direct warehouse prices in ₹ INR",
              ctaLabel: "Shop Now",
            },
          ]}
        />
      </section>

      {/* CategoryChips */}
      <section className="space-y-2">
        <h2 className="text-[14px] font-extrabold uppercase tracking-wider">CategoryChip</h2>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <CategoryChip label="Vegetables" icon="🍅" selected={cat === "veg"} onClick={() => setCat("veg")} />
          <CategoryChip label="Fruits" icon="🥑" selected={cat === "fruits"} onClick={() => setCat("fruits")} />
          <CategoryChip label="Dairy" icon="🧀" selected={cat === "dairy"} onClick={() => setCat("dairy")} />
        </div>
      </section>

      {/* ProductCard */}
      <section className="space-y-2">
        <h2 className="text-[14px] font-extrabold uppercase tracking-wider">ProductCard</h2>
        <div className="grid grid-cols-2 gap-3">
          <ProductCard
            id="demo-1"
            name="Fresh Tomato"
            pricePaise={2400}
            unitLabel="500gm"
            onAdd={() => {}}
          />
          <ProductCard
            id="demo-2"
            name="Green Banana"
            pricePaise={3500}
            mrpPaise={4000}
            unitLabel="500gm"
            discountPercent={12.5}
            cartQty={qty}
            onIncrement={() => setQty((q) => q + 1)}
            onDecrement={() => setQty((q) => Math.max(0, q - 1))}
          />
        </div>
      </section>

      {/* QuantityStepper + PrimaryButton */}
      <section className="space-y-3">
        <h2 className="text-[14px] font-extrabold uppercase tracking-wider">QuantityStepper &amp; PrimaryButton</h2>
        <div className="flex items-center justify-between">
          <span className="text-[14px] font-bold">Quantity: {qty}</span>
          <QuantityStepper value={qty} onChange={setQty} />
        </div>
        <PrimaryButton
          label={`Add - ₹${((qty * 3500) / 100).toFixed(0)}`}
          trailingIcon={<ShoppingBag className="w-4 h-4" />}
        />
        <PrimaryButton
          label="Order Now"
          trailingIcon={<ArrowRight className="w-4 h-4" />}
        />
      </section>

      {/* StatusTimeline + RiderCard */}
      <section className="space-y-3">
        <h2 className="text-[14px] font-extrabold uppercase tracking-wider">Tracking Components</h2>
        <StatusTimeline
          stages={[
            {
              id: "pack",
              label: "Packing your order",
              timestamp: "08:59 PM",
              status: "completed",
              icon: <Package className="w-4 h-4" />,
            },
            {
              id: "way",
              label: "Rider on the way",
              timestamp: "09:02 PM",
              status: "active",
              icon: <Truck className="w-4 h-4" />,
              etaText: "3m:10s",
            },
            {
              id: "done",
              label: "Order has arrived",
              status: "pending",
            },
          ]}
        />
        <RiderCard name="Ramesh Kumar" phone="+91 9876543210" />
      </section>
    </div>
  );
}
