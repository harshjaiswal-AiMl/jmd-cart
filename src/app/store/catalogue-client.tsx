"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Volume2, VolumeX, Maximize2 } from "lucide-react";
import {
  qcColors,
  qcRadii,
  qcTypography,
  HeaderThemeKey,
} from "@/design-system/video-tokens";
import {
  AppHeader,
  HeroOfferRail,
  QcProductCard,
  BottomStack,
  BrandLogo,
  ProductTagType,
} from "@/components/qcommerce";
import type { StoreProductItem } from "@/modules/store/store.service";
import type { SavedAddressDto } from "@/modules/address/address.types";
import type { DeliveryZone } from "@/modules/delivery/delivery.types";
import {
  addToCartAction,
  updateCartQtyAction,
  removeFromCartAction,
} from "@/app/store/cart/actions";
import { toggleWishlistAction } from "@/app/store/wishlist/actions";

interface StoreBannerDto {
  id: string;
  title?: string | null;
  imageUrl?: string | null;
  linkUrl?: string | null;
}

interface CatalogueClientProps {
  user: { id: string; name: string; email: string | null; phone: string } | null;
  initialProducts: StoreProductItem[];
  categories: Array<{ id: string; name: string }>;
  companies: Array<{ id: string; name: string }>;
  banners: StoreBannerDto[];
  savedAddresses: SavedAddressDto[];
  deliveryZones: DeliveryZone[];
  initialCartQuantities: Record<string, number>;
  initialCartTotalPieces: number;
  initialCartTotalPaise: number;
  initialWishlistIds: string[];
}

const CATEGORY_GROUPS = [
  {
    title: "Fresh items",
    items: [
      { label: "Fresh Vegetables", emoji: "🥦" },
      { label: "Fresh Fruits", emoji: "🍎" },
      { label: "Dairy Bread and Eggs", emoji: "🥛" },
      { label: "Meat and Seafood", emoji: "🍗" },
    ],
  },
  {
    title: "Grocery & Kitchen",
    items: [
      { label: "Atta Rice and Dal", emoji: "🌾" },
      { label: "Masalas", emoji: "🌶️" },
      { label: "Oils and Ghee", emoji: "🫙" },
      { label: "Cereals and Breakfast", emoji: "🥣" },
    ],
  },
  {
    title: "Snacks & drinks",
    items: [
      { label: "Cold Drinks and Juices", emoji: "🥤" },
      { label: "Ice Creams and Frozen", emoji: "🍨" },
      { label: "Chips and Namkeens", emoji: "🥨" },
      { label: "Chocolates", emoji: "🍫" },
      { label: "Biscuits and Cakes", emoji: "🍪" },
      { label: "Tea Coffee and Milk", emoji: "☕" },
      { label: "Sauces and Spreads", emoji: "🍯" },
      { label: "Sweet Corner", emoji: "🍬" },
      { label: "Noodles and Pasta", emoji: "🍜" },
      { label: "Frozen Food", emoji: "🧊" },
      { label: "Dry Fruits and Seeds", emoji: "🥜" },
      { label: "Paan Corner", emoji: "🌿" },
    ],
  },
  {
    title: "Beauty & Wellness",
    items: [
      { label: "Bath and Body", emoji: "🧼" },
      { label: "Hair Care", emoji: "🧴" },
      { label: "Skincare", emoji: "✨" },
      { label: "Makeup", emoji: "💄" },
      { label: "Feminine Hygiene", emoji: "🩹" },
      { label: "Sexual Wellness", emoji: "💊" },
      { label: "Health and Pharma", emoji: "🩺" },
      { label: "Baby Care", emoji: "🍼" },
    ],
  },
  {
    title: "Household & Lifestyle",
    items: [
      { label: "Home and Kitchen", emoji: "🍳" },
      { label: "Puja Store", emoji: "🪔" },
      { label: "Cleaners and Repellents", emoji: "🧹" },
      { label: "Toys and Stationery", emoji: "🧸" },
      { label: "Electronics & Appliances", emoji: "🔌" },
      { label: "Fashion", emoji: "👕" },
      { label: "Pet Supplies", emoji: "🐾" },
      { label: "Sports and Fitness", emoji: "🏋️" },
    ],
  },
];

const FEATURED_BRAND_LOGOS = [
  { name: "Aashirvaad", src: "/brand/aashirvad.svg" },
  { name: "Bikaji", src: "/brand/bikaji.svg" },
  { name: "MDH", src: "/brand/mdh-logo.png" },
  { name: "Dawat", src: "/brand/dawat.svg" },
  { name: "Patanjali", src: "/brand/patanjali.svg" },
  { name: "Himalaya", src: "/brand/himalaya.svg" },
  { name: "Saloni", src: "/brand/saloni.svg" },
  { name: "Sundrop", src: "/brand/sundrop.svg" },
];

export function CatalogueClient({
  user,
  initialProducts,
  banners,
  savedAddresses,
  deliveryZones,
  initialCartQuantities,
  initialCartTotalPieces,
  initialCartTotalPaise,
  initialWishlistIds,
}: CatalogueClientProps) {
  const router = useRouter();
  const [themeKey, setThemeKey] = useState<HeaderThemeKey>("lavender");
  const [cartQty, setCartQty] = useState<Record<string, number>>(initialCartQuantities);
  const [cartPieces, setCartPieces] = useState(initialCartTotalPieces);
  const [cartTotalPaise, setCartTotalPaise] = useState(initialCartTotalPaise);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set(initialWishlistIds));
  const [promoIndex, setPromoIndex] = useState(0);
  const [mutedVideo, setMutedVideo] = useState(true);
  const [etaText, setEtaText] = useState("10 mins");
  const [selectedAddressLabel, setSelectedAddressLabel] = useState("Home");
  const [selectedAddressText, setSelectedAddressText] = useState(
    savedAddresses[0]
      ? `${savedAddresses[0].addressLine}, ${savedAddresses[0].area}, ${savedAddresses[0].city}`
      : deliveryZones[0]?.name || "Saharsa Town, Bihar"
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedLoc = window.localStorage.getItem("jmd_selected_location");
    if (savedLoc) {
      try {
        const parsed = JSON.parse(savedLoc);
        if (parsed.label) setSelectedAddressLabel(parsed.label);
        if (parsed.address) setSelectedAddressText(parsed.address);
        if (parsed.eta) setEtaText(parsed.eta);
      } catch {
        // ignore
      }
    }
  }, []);

  const promoSlides =
    banners.length > 0
      ? banners.map((b) => ({
          id: b.id,
          title: b.title || "Monthly Savings Festival",
          subtitle: "Stock up on all your essentials",
          cta: "SHOP NOW",
          bg: qcColors.heroViolet,
        }))
      : [
          {
            id: "s1",
            title: "Monthly Savings Festival",
            subtitle: "Stock up on all your essentials",
            cta: "SHOP NOW",
            bg: qcColors.heroViolet,
          },
          {
            id: "s2",
            title: "Filled Treats Wait",
            subtitle: "Ice creams & chilled beverages in minutes",
            cta: "EXPLORE",
            bg: qcColors.promoMagenta,
          },
          {
            id: "s3",
            title: "Festive Plum Cakes & Gifts",
            subtitle: "Fresh bakery & celebration packs",
            cta: "ORDER NOW",
            bg: "#0F766E",
          },
        ];

  useEffect(() => {
    const t = setInterval(() => {
      setPromoIndex((i) => (i + 1) % promoSlides.length);
    }, 4500);
    return () => clearInterval(t);
  }, [promoSlides.length]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const getProductPrice = (productId: string) => {
    const p = initialProducts.find((item) => item.id === productId);
    return p ? p.unitPricePaise ?? p.mrpPaise : 0;
  };

  const handleAdd = async (productId: string) => {
    if (!user) {
      router.push("/store/auth/login");
      return;
    }
    const price = getProductPrice(productId);
    setCartQty((p) => ({ ...p, [productId]: (p[productId] || 0) + 1 }));
    setCartPieces((c) => c + 1);
    setCartTotalPaise((t) => t + price);

    const res = await addToCartAction(productId, 1);
    if (!res.success) {
      setCartQty((p) => ({ ...p, [productId]: Math.max(0, (p[productId] || 1) - 1) }));
      setCartPieces((c) => Math.max(0, c - 1));
      setCartTotalPaise((t) => Math.max(0, t - price));
      showToast(res.error || "Could not add item");
    }
  };

  const handleQty = async (productId: string, nextQty: number) => {
    if (!user) {
      router.push("/store/auth/login");
      return;
    }
    const prev = cartQty[productId] || 0;
    const delta = nextQty - prev;
    const price = getProductPrice(productId);
    setCartQty((p) => ({ ...p, [productId]: Math.max(0, nextQty) }));
    setCartPieces((c) => Math.max(0, c + delta));
    setCartTotalPaise((t) => Math.max(0, t + delta * price));

    const res =
      nextQty <= 0
        ? await removeFromCartAction(productId)
        : await updateCartQtyAction(productId, nextQty);
    if (!res.success) {
      setCartQty((p) => ({ ...p, [productId]: prev }));
      setCartPieces((c) => Math.max(0, c - delta));
      setCartTotalPaise((t) => Math.max(0, t - delta * price));
      showToast(res.error || "Could not update cart");
    }
  };

  const handleToggleWishlist = async (productId: string) => {
    if (!user) {
      router.push("/store/auth/login");
      return;
    }
    const wasIn = wishlistIds.has(productId);
    setWishlistIds((prev) => {
      const next = new Set(prev);
      if (wasIn) next.delete(productId);
      else next.add(productId);
      return next;
    });
    const res = await toggleWishlistAction(productId);
    if (!res.success) {
      showToast(res.error || "Wishlist update failed");
    }
  };

  const renderRail = (
    items: StoreProductItem[],
    opts?: {
      tag?: ProductTagType;
      variant?: "card" | "magenta";
      chips?: string[];
      lockOfferLabel?: string;
    }
  ) => (
    <div className="flex gap-2.5 overflow-x-auto px-4 py-1 snap-x snap-mandatory no-scrollbar">
      {items.map((p) => (
        <QcProductCard
          key={p.id}
          id={p.id}
          className="w-[118px] shrink-0 snap-start"
          variant={opts?.variant || "card"}
          name={p.name}
          imageUrl={p.imageUrl}
          weightLabel={p.weight?.trim() || p.packLabel || "1 unit"}
          pricePaise={p.unitPricePaise ?? p.mrpPaise}
          mrpPaise={p.mrpPaise}
          tag={opts?.tag || null}
          chips={opts?.chips}
          lockOfferLabel={opts?.lockOfferLabel}
          isWishlisted={wishlistIds.has(p.id)}
          cartQty={cartQty[p.id] || 0}
          isAvailable={p.isAvailable}
          onAdd={() => handleAdd(p.id)}
          onIncrement={() => handleQty(p.id, (cartQty[p.id] || 0) + 1)}
          onDecrement={() => handleQty(p.id, (cartQty[p.id] || 0) - 1)}
          onToggleWishlist={() => handleToggleWishlist(p.id)}
        />
      ))}
    </div>
  );

  const sliceA = initialProducts.slice(0, 8);
  const sliceB = initialProducts.slice(4, 12);
  const sliceC = initialProducts.slice(8, 16);
  const sliceD = initialProducts.slice(12, 20);

  return (
    <div
      className="min-h-screen w-full bg-white pb-32"
      style={{
        fontFamily: qcTypography.fontFamily,
        color: qcColors.text1,
      }}
    >
      {/* A. Dynamic Gradient Header + Sticky Search + Back-to-top */}
      <AppHeader
        etaText={etaText}
        addressLabel={selectedAddressLabel}
        addressText={selectedAddressText}
        themeKey={themeKey}
        readOnlySearch
        onSearchClick={() => router.push("/store/search")}
        onLocationClick={() => router.push("/store/location")}
      />

      <main className="space-y-6 pt-1">
        {/* B. Hero / Offer Rail */}
        <HeroOfferRail
          dealProducts={sliceA}
          popularProducts={sliceB.length ? sliceB : sliceA}
          cartQty={cartQty}
          onAdd={handleAdd}
          onIncrement={(id) => handleQty(id, (cartQty[id] || 0) + 1)}
          onDecrement={(id) => handleQty(id, (cartQty[id] || 0) - 1)}
          onThemeHint={setThemeKey}
        />

        {/* C. Category Quick Strip */}
        <section className="flex gap-3 overflow-x-auto px-4 no-scrollbar">
          {[
            { label: "Fresh", emoji: "🥬" },
            { label: "Maxxsaver", emoji: "💥" },
            { label: "Staples", emoji: "🌾" },
            { label: "Beauty", emoji: "✨" },
            { label: "Snacks", emoji: "🥨" },
            { label: "Dairy", emoji: "🥛" },
          ].map((item, idx) => (
            <Link
              key={idx}
              href={`/store/search?q=${encodeURIComponent(item.label)}`}
              className="flex flex-col items-center gap-1 shrink-0 w-[60px]"
            >
              <div
                className="w-[56px] h-[56px] flex items-center justify-center text-[24px]"
                style={{
                  backgroundColor: qcColors.tileBg,
                  borderRadius: qcRadii.tile,
                }}
              >
                {item.emoji}
              </div>
              <span className="text-[11px] font-semibold text-center leading-tight line-clamp-1">
                {item.label}
              </span>
            </Link>
          ))}
        </section>

        {/* D. Fresh Store Rail + Full-width tinted See All */}
        <section className="space-y-3">
          <div className="px-4 flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Fresh Store</h2>
          </div>
          {renderRail(sliceA, { tag: "BESTSELLER" })}
          <div className="px-4">
            <Link
              href="/store/categories"
              className="w-full h-[44px] flex items-center justify-center text-[13px] font-bold"
              style={{
                backgroundColor: qcColors.tileBg,
                color: qcColors.primaryBlue,
                borderRadius: qcRadii.card,
              }}
            >
              See All &raquo;
            </Link>
          </div>
        </section>

        {/* E. Farm to Door */}
        <section className="space-y-2.5">
          <div className="px-4 flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Farm to Door</h2>
            <Link
              href="/store/categories"
              className="text-[13px] font-bold inline-flex items-center"
              style={{ color: qcColors.primaryBlue }}
            >
              See All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {renderRail(sliceB.length ? sliceB : sliceA, { tag: "TRENDING" })}
        </section>

        {/* F. Category Grids (4 columns, 72px tiles) */}
        <section className="px-4 space-y-5">
          {CATEGORY_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2.5">
              <h2 className="text-[16px] font-bold">{group.title}</h2>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5 md:gap-4">
                {group.items.map((item) => (
                  <Link
                    key={item.label}
                    href={`/store/search?q=${encodeURIComponent(item.label)}`}
                    className="flex flex-col items-center gap-1.5 text-center"
                  >
                    <div
                      className="w-full aspect-square max-w-[76px] flex items-center justify-center text-[28px]"
                      style={{
                        backgroundColor: qcColors.tileBg,
                        borderRadius: qcRadii.tile,
                      }}
                    >
                      {item.emoji}
                    </div>
                    <span className="text-[11px] leading-[13px] font-medium line-clamp-2">
                      {item.label}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* G. Shop by Store (arch-topped pastel tiles) */}
        <section className="space-y-2.5">
          <h2 className="px-4 text-[16px] font-bold">Shop by Store</h2>
          <div className="flex gap-3 overflow-x-auto px-4 no-scrollbar">
            {[
              { name: "Daily Store", emoji: "🛒", bg: "#E0E7FF" },
              { name: "Sports & Fitness", emoji: "🏋️", bg: "#DCFCE7" },
              { name: "Gourmet Store", emoji: "🫒", bg: "#FEF3C7" },
              { name: "Travel Store", emoji: "🎒", bg: "#E0F2FE" },
              { name: "Puja Store", emoji: "🪔", bg: "#FCE7F3" },
              { name: "Pet Store", emoji: "🐶", bg: "#ECFCCB" },
              { name: "Book Store", emoji: "📚", bg: "#F3E8FF" },
            ].map((store) => (
              <Link
                key={store.name}
                href={`/store/search?q=${encodeURIComponent(store.name)}`}
                className="w-[82px] shrink-0 flex flex-col items-center gap-1.5 text-center"
              >
                <div
                  className="w-[82px] h-[94px] rounded-t-full rounded-b-xl flex items-center justify-center text-[32px]"
                  style={{ backgroundColor: store.bg }}
                >
                  {store.emoji}
                </div>
                <span className="text-[11px] font-semibold leading-tight line-clamp-2">
                  {store.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* H. Most Loved Brands (3 tall portrait overlay cards) */}
        <section className="space-y-2.5">
          <h2 className="px-4 text-[16px] font-bold">Most loved brands</h2>
          <div className="grid grid-cols-3 gap-2.5 px-4">
            {[
              { title: "Fresh today, fresh tomorrow", bg: "#3B21CB", tag: "JMD Fresh" },
              { title: "A smarter kind of snack", bg: "#7B1A8C", tag: "Bikaji" },
              { title: "Pure spices, rich aroma", bg: "#0F766E", tag: "MDH" },
            ].map((card) => (
              <Link
                key={card.tag}
                href={`/store/search?q=${encodeURIComponent(card.tag)}`}
                className="h-[146px] p-2.5 flex flex-col justify-between text-white"
                style={{
                  backgroundColor: card.bg,
                  borderRadius: qcRadii.card,
                }}
              >
                <span className="text-[10px] font-bold uppercase opacity-80">
                  {card.tag}
                </span>
                <p className="text-[12px] leading-[15px] font-extrabold">
                  {card.title}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* I. Promo Banner Carousel */}
        <section className="px-4 space-y-2">
          <div
            className="relative p-4 text-white overflow-hidden flex items-center justify-between"
            style={{
              backgroundColor: promoSlides[promoIndex].bg,
              borderRadius: qcRadii.tile,
            }}
          >
            <div className="space-y-1 max-w-[65%]">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/25">
                {promoIndex + 1}/{promoSlides.length}
              </span>
              <h3 className="text-[17px] leading-[21px] font-extrabold pt-1">
                {promoSlides[promoIndex].title}
              </h3>
              <p className="text-[11px] text-white/85">
                {promoSlides[promoIndex].subtitle}
              </p>
            </div>
            <Link
              href="/store/deals/70-off"
              className="px-3.5 py-2 bg-white rounded-full text-[11px] font-extrabold shrink-0"
              style={{ color: qcColors.text1 }}
            >
              {promoSlides[promoIndex].cta}
            </Link>
          </div>
          <div className="flex items-center justify-center gap-1">
            {promoSlides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setPromoIndex(idx)}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: idx === promoIndex ? "16px" : "6px",
                  backgroundColor:
                    idx === promoIndex ? qcColors.primaryBlue : "#D1D5DB",
                }}
              />
            ))}
          </div>
        </section>

        {/* J. Featured Favourites (64px white brand tiles) */}
        <section className="space-y-2.5">
          <h2 className="px-4 text-[16px] font-bold">Featured Favourites</h2>
          <div className="flex gap-2.5 overflow-x-auto px-4 no-scrollbar">
            {FEATURED_BRAND_LOGOS.map((b) => (
              <Link
                key={b.name}
                href={`/store/search?q=${encodeURIComponent(b.name)}`}
                className="w-16 h-16 shrink-0 bg-white border p-2 flex items-center justify-center"
                style={{
                  borderColor: qcColors.border,
                  borderRadius: qcRadii.tile,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.src}
                  alt={b.name}
                  className="max-h-10 w-auto object-contain"
                />
              </Link>
            ))}
          </div>
        </section>

        {/* K. Trending Today */}
        <section className="space-y-2.5">
          <h2 className="px-4 text-[16px] font-bold">Trending today</h2>
          <div className="flex gap-3 overflow-x-auto px-4 snap-x no-scrollbar">
            {[
              { title: "Frizz Off, Shine On", bg: "#0F766E", count: "1/8" },
              { title: "Kitchen Upgrade Deals", bg: "#E23744", count: "2/8" },
            ].map((b) => (
              <div
                key={b.title}
                className="w-[300px] shrink-0 snap-start p-4 text-white flex items-center justify-between"
                style={{
                  backgroundColor: b.bg,
                  borderRadius: qcRadii.tile,
                }}
              >
                <div>
                  <span className="text-[10px] font-bold bg-black/25 px-2 py-0.5 rounded-full">
                    {b.count}
                  </span>
                  <p className="text-[17px] font-extrabold mt-2">{b.title}</p>
                </div>
                <Link
                  href="/store/deals/70-off"
                  className="px-3.5 py-1.5 bg-white rounded-full text-[11px] font-extrabold"
                  style={{ color: qcColors.text1 }}
                >
                  SHOP NOW
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* L. Choose Healthy, Choose JMD Cart */}
        <section className="space-y-2.5">
          <div className="px-4 flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Choose Healthy, Choose JMD Cart</h2>
            <Link
              href="/store/categories"
              className="text-[13px] font-bold inline-flex items-center"
              style={{ color: qcColors.primaryBlue }}
            >
              See All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {renderRail(sliceC.length ? sliceC : sliceA, {
            tag: "SWITCH",
            chips: ["High Durability", "LOWEST PRICE"],
          })}
        </section>

        {/* M. Worth Your Attention */}
        <section className="px-4 space-y-2.5">
          <h2 className="text-[16px] font-bold">Worth your attention</h2>
          <div
            className="relative h-[180px] p-4 flex flex-col justify-between text-white overflow-hidden"
            style={{
              background: "linear-gradient(135deg, #1B1B24 0%, #3B21CB 100%)",
              borderRadius: qcRadii.tile,
            }}
          >
            <div className="flex justify-end gap-2">
              <button
                type="button"
                aria-label={mutedVideo ? "Unmute" : "Mute"}
                onClick={() => setMutedVideo((m) => !m)}
                className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center"
              >
                {mutedVideo ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <Link
                href="/store/deals/freebies"
                aria-label="Expand showcase"
                className="w-8 h-8 rounded-full bg-black/40 flex items-center justify-center"
              >
                <Maximize2 className="w-4 h-4" />
              </Link>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase text-yellow-300">
                JMD Cart Fresh Showcase
              </p>
              <p className="text-[18px] font-extrabold">
                Direct Warehouse Quality, Zero Middlemen
              </p>
            </div>
          </div>
        </section>

        {/* N. For Trendsetting Homes */}
        <section className="space-y-2.5">
          <h2 className="px-4 text-[16px] font-bold">For trendsetting homes</h2>
          {renderRail(sliceD.length ? sliceD : sliceA)}
        </section>

        {/* O. BEST PRICES, ALWAYS! */}
        <section className="space-y-3">
          <div className="px-4 flex items-center gap-2 justify-center">
            <span className="h-[1px] flex-1 bg-fuchsia-300" />
            <span
              className="text-[13px] font-black italic uppercase tracking-wider"
              style={{ color: qcColors.promoMagenta }}
            >
              ◆ BEST PRICES, ALWAYS! ◆
            </span>
            <span className="h-[1px] flex-1 bg-fuchsia-300" />
          </div>
          {renderRail(sliceA, { variant: "magenta" })}
          <div className="px-4 flex justify-center">
            <Link
              href="/store/deals/70-off"
              className="px-4 py-2 rounded-full text-[11px] font-black text-white"
              style={{
                background: `linear-gradient(90deg, ${qcColors.promoMagenta} 0%, #DB2777 100%)`,
              }}
            >
              &laquo; SEE MORE ITEMS AT LOW PRICES! &raquo;
            </Link>
          </div>
        </section>

        {/* P. Seasonal & Exotic Finds */}
        <section className="space-y-2.5">
          <h2 className="px-4 text-[16px] font-bold">Seasonal &amp; exotic finds</h2>
          {renderRail(sliceB.length ? sliceB : sliceA, { tag: "HIGH PROTEIN" })}
        </section>

        {/* Q. Guilt Free Joy */}
        <section className="space-y-2.5">
          <div className="px-4 flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Guilt free joy</h2>
            <Link
              href="/store/categories"
              className="text-[13px] font-bold inline-flex items-center"
              style={{ color: qcColors.primaryBlue }}
            >
              See All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {renderRail(sliceC.length ? sliceC : sliceA, {
            tag: "PRICE DROP",
            chips: ["Low Calorie", "No Added Sugar"],
          })}
        </section>

        {/* R. Breakfast & Cereals */}
        <section className="space-y-2.5">
          <h2 className="px-4 text-[16px] font-bold">Breakfast &amp; cereals</h2>
          {renderRail(sliceA)}
        </section>

        {/* S. Pet Supplies up to 50% off */}
        <section className="space-y-3">
          <h2 className="px-4 text-[16px] font-bold">Pet supplies up to 50% off</h2>
          {renderRail(sliceD.length ? sliceD : sliceA, {
            lockOfferLabel: "₹170 SHOP FOR ₹599",
          })}
        </section>

        {/* T. Footer */}
        <footer
          className="px-5 py-8 mt-4 space-y-2"
          style={{ backgroundColor: qcColors.imageBg }}
        >
          <div className="opacity-65">
            <BrandLogo variant="full" size="lg" />
          </div>
          <p className="text-[12px] font-semibold" style={{ color: qcColors.text2 }}>
            Crafted with ♥ in Saharsa, India
          </p>
          <p className="text-[10px]" style={{ color: qcColors.textMuted }}>
            JMD Cart · Direct Grocery &amp; Wholesale Delivery · Helpline +91 6278 223400
          </p>
        </footer>
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full text-[12px] font-bold text-white shadow-lg"
          style={{ backgroundColor: qcColors.text1 }}
        >
          {toast}
        </div>
      )}

      {/* Persistent Bottom Stack (Mint Strip + 5-tab Nav) */}
      <BottomStack
        cartTotalPaise={cartTotalPaise}
        cartTotalPieces={cartPieces}
      />
    </div>
  );
}
