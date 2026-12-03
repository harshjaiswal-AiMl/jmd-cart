"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  ShoppingBag,
  Bell,
} from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { PrimaryButton, QuantityStepper } from "@/components/design-system";
import { ProductImage } from "@/components/common/ProductImage";
import { StoreProductItem } from "@/modules/store/store.service";
import { addToCartAction } from "@/app/store/cart/actions";
import { toggleWishlistAction } from "@/app/store/wishlist/actions";

interface ProductDetailClientProps {
  product: StoreProductItem;
  relatedProducts?: StoreProductItem[];
  categories?: Array<{ id: string; name: string }>;
  isLoggedIn?: boolean;
  userName?: string;
  initialInWishlist?: boolean;
  wishlistCount?: number;
  cartSummary?: {
    totalPieces: number;
    itemsCount: number;
    totalPaise: number;
  };
}

export function ProductDetailClient({
  product,
  isLoggedIn = false,
  initialInWishlist = false,
}: ProductDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedQty, setSelectedQty] = useState<number>(1);
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [inWishlist, setInWishlist] = useState<boolean>(initialInWishlist);
  const [notifySubscribed, setNotifySubscribed] = useState(false);
  const [notifyBusy, setNotifyBusy] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const unitPricePaise = product.unitPricePaise ?? product.mrpPaise;
  const hasDiscount = product.mrpPaise > unitPricePaise;
  const discountPct = hasDiscount
    ? Math.round(((product.mrpPaise - unitPricePaise) / product.mrpPaise) * 1000) / 10
    : 0;
  const unitLabel = product.weight?.trim() || product.packLabel || "1 unit";
  const totalPaise = unitPricePaise * selectedQty;
  const formattedTotal = `₹${(totalPaise / 100).toFixed(totalPaise % 100 === 0 ? 0 : 2)}`;
  const formattedPrice = `₹${(unitPricePaise / 100).toFixed(unitPricePaise % 100 === 0 ? 0 : 2)}`;
  const formattedMrp = `₹${(product.mrpPaise / 100).toFixed(product.mrpPaise % 100 === 0 ? 0 : 2)}`;

  const images = [product.imageUrl].filter(Boolean) as string[];
  const slideCount = Math.max(1, images.length);

  useEffect(() => {
    if (!isLoggedIn || product.isAvailable) return;
    fetch(`/api/store/notify-me?productId=${product.id}`)
      .then((r) => r.json())
      .then((d) => setNotifySubscribed(Boolean(d.subscribed)))
      .catch(() => {});
  }, [isLoggedIn, product.id, product.isAvailable]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleToggleWishlist = () => {
    if (!isLoggedIn) {
      router.push("/store/auth/login");
      return;
    }
    const prev = inWishlist;
    setInWishlist(!prev);
    startTransition(async () => {
      const res = await toggleWishlistAction(product.id);
      if (!res.success) {
        setInWishlist(prev);
        showToast(res.error || "Could not update wishlist");
      }
    });
  };

  const handleAddToCart = () => {
    if (!isLoggedIn) {
      router.push("/store/auth/login");
      return;
    }
    startTransition(async () => {
      const res = await addToCartAction(product.id, selectedQty);
      if (res.success) {
        showToast(`Added ${selectedQty} × ${product.name} to bag`);
      } else {
        showToast(res.error || "Failed to add to bag");
      }
    });
  };

  const handleToggleNotifyMe = async () => {
    if (!isLoggedIn) {
      router.push("/store/auth/login");
      return;
    }
    setNotifyBusy(true);
    try {
      if (notifySubscribed) {
        await fetch(`/api/store/notify-me?productId=${product.id}`, { method: "DELETE" });
        setNotifySubscribed(false);
        showToast("Unsubscribed from restock alerts.");
      } else {
        const res = await fetch("/api/store/notify-me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id }),
        });
        const d = await res.json();
        setNotifySubscribed(true);
        showToast(d.message || "We will notify you when back in stock!");
      }
    } finally {
      setNotifyBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen max-w-[430px] mx-auto flex flex-col justify-between"
      style={{
        backgroundColor: jmdColors.white,
        color: jmdColors.textPrimary,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      {/* Top Bar */}
      <header className="px-4 pt-4 pb-2 flex items-center justify-between">
        <Link
          href="/store"
          aria-label="Back to store"
          className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-gray-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-[17px] font-bold">Product Details</h1>
        <Link
          href="/store/cart"
          aria-label="Shopping bag"
          className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-gray-100"
        >
          <ShoppingBag className="w-5 h-5" />
        </Link>
      </header>

      {/* Image Carousel */}
      <div className="px-4 py-3 relative flex flex-col items-center">
        <div className="w-full h-[220px] flex items-center justify-center relative">
          {slideCount > 1 && (
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => setActiveSlide((s) => (s - 1 + slideCount) % slideCount)}
              className="absolute left-0 w-9 h-9 flex items-center justify-center rounded-full"
              style={{ color: jmdColors.textSecondary }}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <ProductImage
            src={images[activeSlide] ?? null}
            alt={product.name}
            size={640}
            className="max-h-[200px] w-auto object-contain"
            priority
          />

          {slideCount > 1 && (
            <button
              type="button"
              aria-label="Next image"
              onClick={() => setActiveSlide((s) => (s + 1) % slideCount)}
              className="absolute right-0 w-9 h-9 flex items-center justify-center rounded-full"
              style={{ color: jmdColors.textSecondary }}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-1.5 mt-2">
          {Array.from({ length: slideCount }).map((_, idx) => (
            <span
              key={idx}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: idx === activeSlide ? "14px" : "6px",
                backgroundColor:
                  idx === activeSlide ? jmdColors.primaryBlack : "#D1D5DB",
              }}
            />
          ))}
        </div>
      </div>

      {/* Grey Rounded Detail Card (matches ref-3) */}
      <section
        className="flex-1 mx-3 mb-3 p-5 flex flex-col justify-between gap-5"
        style={{
          backgroundColor: jmdColors.surfaceGrey,
          borderRadius: jmdRadii["2xl"],
        }}
      >
        <div className="space-y-3">
          {/* Name + Favourite Heart */}
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-[22px] leading-[28px] font-extrabold tracking-tight">
              {product.name}
            </h2>

            <button
              type="button"
              aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
              onClick={handleToggleWishlist}
              className="w-11 h-11 shrink-0 flex items-center justify-center shadow-xs transition-transform active:scale-90"
              style={{
                backgroundColor: jmdColors.white,
                borderRadius: jmdRadii.sm,
              }}
            >
              <Heart
                className="w-5 h-5"
                style={{
                  color: inWishlist ? jmdColors.heartRed : jmdColors.textMuted,
                  fill: inWishlist ? jmdColors.heartRed : "none",
                }}
              />
            </button>
          </div>

          {/* POPULAR / Category Tag */}
          <div className="flex items-center gap-2">
            <span
              className="px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide"
              style={{
                backgroundColor: jmdColors.popularBadgeBg,
                color: jmdColors.popularBadgeText,
                borderRadius: jmdRadii.xs,
              }}
            >
              {product.categoryName || "POPULAR"}
            </span>
            {product.companyName && (
              <span
                className="text-[12px] font-semibold"
                style={{ color: jmdColors.textSecondary }}
              >
                {product.companyName}
              </span>
            )}
          </div>

          {/* Unit/Weight */}
          <p className="text-[13px] font-medium" style={{ color: jmdColors.textSecondary }}>
            {unitLabel}
          </p>

          {/* Price + Struck MRP + Discount Badge */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-baseline gap-2.5">
              <span className="text-[26px] leading-[30px] font-extrabold">
                {formattedPrice}
              </span>
              {hasDiscount && (
                <span
                  className="text-[16px] font-semibold line-through"
                  style={{ color: jmdColors.struckPriceGreen }}
                >
                  {formattedMrp}
                </span>
              )}
            </div>

            {discountPct > 0 && (
              <span
                className="px-2.5 py-1 text-[12px] font-bold"
                style={{
                  backgroundColor: jmdColors.discountBadgeBg,
                  color: jmdColors.discountBadgeText,
                  borderRadius: jmdRadii.pill,
                }}
              >
                {discountPct}% off
              </span>
            )}
          </div>

          {/* Description */}
          <p className="text-[14px] leading-[20px]" style={{ color: jmdColors.textSecondary }}>
            Fresh {product.name} ({unitLabel}) sourced directly by jmdcart with verified quality and GST invoice support.
          </p>
        </div>

        {/* Quantity Row + Bottom Action */}
        <div className="space-y-3">
          {product.isAvailable && (
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{
                backgroundColor: jmdColors.white,
                borderRadius: jmdRadii.md,
              }}
            >
              <span className="text-[14px] font-bold">
                Quantity: {selectedQty} × {unitLabel}
              </span>
              <QuantityStepper
                value={selectedQty}
                min={1}
                max={Math.max(1, product.totalAvailableQty)}
                onChange={setSelectedQty}
              />
            </div>
          )}

          {product.isAvailable ? (
            <PrimaryButton
              label={`Add - ${formattedTotal}`}
              style={{ backgroundColor: "#2F5FD0" }}
              loading={isPending}
              onClick={handleAddToCart}
              trailingIcon={<ShoppingBag className="w-4 h-4" />}
            />
          ) : (
            <div className="space-y-2">
              <PrimaryButton label="Out of Stock" disabled />
              <PrimaryButton
                variant="outline"
                label={notifySubscribed ? "Subscribed to Restock Alert" : "Notify Me When Available"}
                loading={notifyBusy}
                onClick={handleToggleNotifyMe}
                trailingIcon={<Bell className="w-4 h-4" />}
              />
            </div>
          )}
        </div>
      </section>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-[13px] font-bold shadow-lg"
          style={{
            backgroundColor: jmdColors.primaryBlack,
            color: jmdColors.white,
            borderRadius: jmdRadii.pill,
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
