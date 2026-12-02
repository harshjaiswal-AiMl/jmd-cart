"use client";

import React from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { ProductImage } from "@/components/common/ProductImage";

export interface ProductCardProps {
  id: string;
  name: string;
  imageUrl?: string | null;
  pricePaise: number;
  mrpPaise?: number;
  unitLabel: string; // e.g. "500gm"
  discountPercent?: number;
  cartQty?: number;
  isAvailable?: boolean;
  onAdd?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  href?: string;
}

export function ProductCard({
  id,
  name,
  imageUrl,
  pricePaise,
  mrpPaise,
  unitLabel,
  discountPercent,
  cartQty = 0,
  isAvailable = true,
  onAdd,
  onIncrement,
  onDecrement,
  href,
}: ProductCardProps) {
  const computedDiscount =
    typeof discountPercent === "number"
      ? discountPercent
      : mrpPaise && mrpPaise > pricePaise
        ? Math.round(((mrpPaise - pricePaise) / mrpPaise) * 1000) / 10
        : 0;

  const formattedPrice = `₹${(pricePaise / 100).toFixed(pricePaise % 100 === 0 ? 0 : 2)}`;
  const targetHref = href || `/store/products/${id}`;

  return (
    <div
      className="relative flex flex-col justify-between p-2 transition-transform active:scale-[0.99]"
      style={{
        fontFamily: jmdTypography.fontFamily,
        backgroundColor: jmdColors.surfaceGrey,
        borderRadius: jmdRadii.lg,
      }}
    >
      {/* Top-right discount badge */}
      {computedDiscount > 0 && (
        <span
          className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 text-[11px] font-bold"
          style={{
            backgroundColor: jmdColors.discountBadgeBg,
            color: jmdColors.discountBadgeText,
            borderRadius: jmdRadii.pill,
          }}
        >
          {computedDiscount}% off
        </span>
      )}

      {/* Product image */}
      <Link
        href={targetHref}
        className="w-full h-[108px] flex items-center justify-center p-2 overflow-hidden"
      >
        <ProductImage
          src={imageUrl ?? null}
          alt={name}
          className="max-h-[92px] w-auto object-contain"
        />
      </Link>

      {/* Inner white rounded block */}
      <div
        className="p-2.5 flex flex-col gap-1.5"
        style={{
          backgroundColor: jmdColors.white,
          borderRadius: jmdRadii.md,
        }}
      >
        <Link
          href={targetHref}
          className="text-[13px] leading-[17px] font-semibold line-clamp-1 hover:underline"
          style={{ color: jmdColors.textPrimary }}
        >
          {name}
        </Link>

        <div className="flex items-center justify-between gap-1">
          <div className="flex items-baseline gap-0.5 min-w-0">
            <span
              className="text-[15px] font-extrabold"
              style={{ color: jmdColors.textPrimary }}
            >
              {formattedPrice}
            </span>
            <span
              className="text-[11px] font-medium truncate"
              style={{ color: jmdColors.textSecondary }}
            >
              /{unitLabel}
            </span>
          </div>

          {!isAvailable ? (
            <span
              className="text-[10px] font-bold px-2 py-1 rounded-lg"
              style={{
                backgroundColor: jmdColors.surfaceGrey,
                color: jmdColors.textSecondary,
              }}
            >
              Out
            </span>
          ) : cartQty > 0 && onIncrement && onDecrement ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                aria-label={`Decrease ${name}`}
                onClick={(e) => {
                  e.preventDefault();
                  onDecrement();
                }}
                className="w-6 h-6 flex items-center justify-center rounded-md"
                style={{
                  backgroundColor: jmdColors.primaryBlack,
                  color: jmdColors.white,
                }}
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-[12px] font-bold w-4 text-center">
                {cartQty}
              </span>
              <button
                type="button"
                aria-label={`Increase ${name}`}
                onClick={(e) => {
                  e.preventDefault();
                  onIncrement();
                }}
                className="w-6 h-6 flex items-center justify-center rounded-md"
                style={{
                  backgroundColor: jmdColors.primaryBlack,
                  color: jmdColors.white,
                }}
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : onAdd ? (
            <button
              type="button"
              aria-label={`Add ${name} to cart`}
              onClick={(e) => {
                e.preventDefault();
                onAdd();
              }}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-transform active:scale-90"
              style={{
                backgroundColor: jmdColors.primaryBlack,
                color: jmdColors.white,
              }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
