"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Plus, Minus, Star, Lock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { qcColors, qcRadii, qcTypography } from "@/design-system/video-tokens";
import { ProductImage } from "@/components/common/ProductImage";

export type ProductTagType =
  | "BESTSELLER"
  | "TRENDING"
  | "HIGH PROTEIN"
  | "SWITCH"
  | "PRICE DROP"
  | null;

export interface QcProductCardProps {
  id: string;
  name: string;
  imageUrl?: string | null;
  weightLabel: string;
  pricePaise: number;
  mrpPaise?: number;
  unitPriceLabel?: string | null;
  etaText?: string;
  rating?: number | null;
  reviewCount?: number | null;
  tag?: ProductTagType;
  chips?: string[];
  lockOfferLabel?: string | null;
  isVeg?: boolean;
  isWishlisted?: boolean;
  cartQty?: number;
  isAvailable?: boolean;
  variant?: "card" | "row" | "magenta";
  className?: string;
  onAdd?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onToggleWishlist?: () => void;
}

function formatINR(paise: number): string {
  const r = paise / 100;
  return `₹${r.toFixed(paise % 100 === 0 ? 0 : 2)}`;
}

export function QcProductCard({
  id,
  name,
  imageUrl,
  weightLabel,
  pricePaise,
  mrpPaise,
  unitPriceLabel,
  etaText = "11 MINS",
  rating = 4.5,
  reviewCount = 128,
  tag = null,
  chips = [],
  lockOfferLabel = null,
  isVeg = true,
  isWishlisted = false,
  cartQty = 0,
  isAvailable = true,
  variant = "card",
  className = "",
  onAdd,
  onIncrement,
  onDecrement,
  onToggleWishlist,
}: QcProductCardProps) {
  const hasDiscount = Boolean(mrpPaise && mrpPaise > pricePaise);
  const discountPct =
    hasDiscount && mrpPaise
      ? Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100)
      : 0;
  const savePaise = hasDiscount && mrpPaise ? mrpPaise - pricePaise : 0;

  if (variant === "row") {
    return (
      <div
        className="flex items-center justify-between gap-2.5 py-2 border-b last:border-b-0"
        style={{
          borderColor: qcColors.border,
          fontFamily: qcTypography.fontFamily,
        }}
      >
        <Link
          href={`/store/products/${id}`}
          className="flex items-center gap-2.5 min-w-0 flex-1"
        >
          <div
            className="w-12 h-12 shrink-0 flex items-center justify-center p-1 overflow-hidden"
            style={{
              backgroundColor: qcColors.bgApp,
              borderRadius: qcRadii.chip,
              border: `1px solid ${qcColors.border}`,
            }}
          >
            <ProductImage
              src={imageUrl ?? null}
              alt={name}
              className="max-h-10 w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <p
              className="text-[12px] leading-[15px] font-semibold line-clamp-2"
              style={{ color: qcColors.text1 }}
            >
              {name}
            </p>
            <p
              className="text-[10px] font-medium mt-0.5"
              style={{ color: qcColors.text2 }}
            >
              {weightLabel}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isAvailable ? (
            <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-gray-100 text-gray-500">
              OUT
            </span>
          ) : cartQty > 0 ? (
            <div
              className="inline-flex items-center h-[30px] px-1.5 gap-1.5"
              style={{
                backgroundColor: qcColors.primaryBlue,
                color: "#FFFFFF",
                borderRadius: qcRadii.chip,
              }}
            >
              <button
                type="button"
                aria-label={`Decrease ${name}`}
                onClick={onDecrement}
                className="w-5 h-5 flex items-center justify-center"
              >
                <Minus className="w-3 h-3" strokeWidth={2.5} />
              </button>
              <span className="text-[12px] font-bold tabular-nums">{cartQty}</span>
              <button
                type="button"
                aria-label={`Increase ${name}`}
                onClick={onIncrement}
                className="w-5 h-5 flex items-center justify-center"
              >
                <Plus className="w-3 h-3" strokeWidth={2.5} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="h-[30px] px-3 text-[12px] font-bold transition-transform active:scale-95"
              style={{
                border: `1.5px solid ${qcColors.primaryBlue}`,
                color: qcColors.primaryBlue,
                backgroundColor: qcColors.bgApp,
                borderRadius: qcRadii.chip,
              }}
            >
              ADD
            </button>
          )}

          <div className="text-right min-w-[44px]">
            {hasDiscount && mrpPaise && (
              <p
                className="text-[10px] line-through leading-none"
                style={{ color: qcColors.text2 }}
              >
                {formatINR(mrpPaise)}
              </p>
            )}
            <p
              className="text-[13px] font-bold leading-tight tabular-nums"
              style={{ color: qcColors.text1 }}
            >
              {formatINR(pricePaise)}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isMagenta = variant === "magenta";

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden ${className}`}
      style={{
        fontFamily: qcTypography.fontFamily,
        backgroundColor: isMagenta ? qcColors.promoMagenta : qcColors.bgApp,
        border: isMagenta ? "none" : `1px solid ${qcColors.border}`,
        borderRadius: qcRadii.card,
        padding: isMagenta ? "8px" : "0",
      }}
    >
      {isMagenta && (
        <div className="text-white pb-1.5 px-1">
          <p className="text-[12px] font-extrabold leading-tight">
            {discountPct > 0 ? `${discountPct}% OFF` : "BEST DEAL"}
          </p>
          {savePaise > 0 && (
            <p className="text-[10px] font-bold opacity-90">
              SAVE {formatINR(savePaise)}
            </p>
          )}
        </div>
      )}

      {/* Square Image Area */}
      <div
        className="relative w-full aspect-square flex items-center justify-center p-2"
        style={{
          backgroundColor: isMagenta ? qcColors.bgApp : qcColors.imageBg,
          borderRadius: isMagenta ? qcRadii.chip : "0",
        }}
      >
        {/* Top-left corner tag */}
        {tag && (
          <span
            className="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-white"
            style={{
              backgroundColor:
                tag === "PRICE DROP"
                  ? qcColors.dangerRed
                  : tag === "SWITCH"
                    ? qcColors.text1
                    : qcColors.primaryBlue,
              borderRadius: "4px",
            }}
          >
            {tag}
          </span>
        )}

        {/* Top-right Bookmark */}
        <button
          type="button"
          aria-label={isWishlisted ? `Remove ${name} from saved` : `Save ${name}`}
          onClick={onToggleWishlist}
          className="absolute top-1.5 right-1.5 z-10 w-7 h-7 flex items-center justify-center rounded-full bg-white/85"
        >
          <Bookmark
            className="w-3.5 h-3.5"
            strokeWidth={1.75}
            style={{
              color: isWishlisted ? qcColors.primaryBlue : qcColors.text2,
              fill: isWishlisted ? qcColors.primaryBlue : "none",
            }}
          />
        </button>

        <Link
          href={`/store/products/${id}`}
          className="w-full h-full flex items-center justify-center"
        >
          <ProductImage
            src={imageUrl ?? null}
            alt={name}
            className="max-h-[84%] w-auto object-contain"
          />
        </Link>

        {/* Bottom-left Veg indicator */}
        <span
          className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 rounded-[3px] bg-white flex items-center justify-center"
          style={{
            border: `1.5px solid ${isVeg ? qcColors.successGreen : qcColors.dangerRed}`,
          }}
          title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: isVeg ? qcColors.successGreen : qcColors.dangerRed,
            }}
          />
        </span>

        {/* 3 carousel dots */}
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5">
          <span className="w-1.5 h-1 rounded-full bg-gray-600" />
          <span className="w-1 h-1 rounded-full bg-gray-300" />
          <span className="w-1 h-1 rounded-full bg-gray-300" />
        </div>

        {/* Bottom-right + / Stepper morph (150ms) */}
        {!isAvailable ? (
          <span
            className="absolute -bottom-2 right-1.5 z-10 px-2 py-1 text-[9px] font-bold bg-white border"
            style={{
              borderColor: qcColors.border,
              color: qcColors.text2,
              borderRadius: qcRadii.chip,
            }}
          >
            OUT
          </span>
        ) : (
          <div className="absolute -bottom-2 right-1.5 z-10">
            <AnimatePresence mode="wait" initial={false}>
              {cartQty > 0 ? (
                <motion.div
                  key="stepper"
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-[34px] px-1.5 flex items-center gap-1.5 shadow-sm"
                  style={{
                    backgroundColor: qcColors.primaryBlue,
                    color: "#FFFFFF",
                    borderRadius: qcRadii.chip,
                  }}
                >
                  <button
                    type="button"
                    aria-label={`Decrease ${name}`}
                    onClick={onDecrement}
                    className="w-6 h-6 flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </button>
                  <span className="text-[12px] font-bold tabular-nums min-w-[12px] text-center">
                    {cartQty}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${name}`}
                    onClick={onIncrement}
                    className="w-6 h-6 flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </button>
                </motion.div>
              ) : (
                <motion.button
                  key="add"
                  type="button"
                  aria-label={`Add ${name}`}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  onClick={onAdd}
                  className="w-9 h-9 flex items-center justify-center bg-white shadow-sm active:scale-90"
                  style={{
                    border: `1.5px solid ${qcColors.primaryBlue}`,
                    color: qcColors.primaryBlue,
                    borderRadius: qcRadii.chip,
                  }}
                >
                  <Plus className="w-4 h-4" strokeWidth={2.4} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Meta section */}
      <Link
        href={`/store/products/${id}`}
        className={`pt-3 px-2 pb-2 flex-1 flex flex-col justify-between gap-1 ${
          isMagenta ? "bg-white mt-1.5 rounded-lg" : ""
        }`}
      >
        <div className="space-y-0.5">
          <p
            className="text-[10px] font-medium truncate"
            style={{ color: qcColors.text2 }}
          >
            {weightLabel}
          </p>

          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span
              className="text-[13px] font-extrabold tabular-nums"
              style={{ color: qcColors.text1 }}
            >
              {formatINR(pricePaise)}
            </span>
            {hasDiscount && mrpPaise && (
              <span
                className="text-[10px] line-through tabular-nums"
                style={{ color: qcColors.text2 }}
              >
                {formatINR(mrpPaise)}
              </span>
            )}
          </div>

          {unitPriceLabel && (
            <p className="text-[10px]" style={{ color: qcColors.text2 }}>
              {unitPriceLabel}
            </p>
          )}

          {discountPct > 0 && (
            <p
              className="text-[10px] font-extrabold"
              style={{ color: qcColors.successGreen }}
            >
              {discountPct}% OFF
            </p>
          )}

          <p
            className="text-[12px] leading-[15px] font-semibold line-clamp-2 pt-0.5"
            style={{ color: qcColors.text1 }}
          >
            {name}
          </p>
        </div>

        <div className="space-y-1 pt-0.5">
          <div className="flex items-center gap-1.5 text-[10px]">
            {rating && (
              <span className="inline-flex items-center gap-0.5 font-bold" style={{ color: qcColors.starGreen }}>
                <Star className="w-2.5 h-2.5 fill-current" />
                {rating.toFixed(1)}
                {reviewCount ? (
                  <span style={{ color: qcColors.text2 }}>({reviewCount})</span>
                ) : null}
              </span>
            )}
            <span className="font-semibold uppercase" style={{ color: qcColors.text2 }}>
              {etaText}
            </span>
          </div>

          {chips.slice(0, 2).map((chip) => (
            <span
              key={chip}
              className="inline-block mr-1 px-1.5 py-0.5 text-[9px] font-semibold truncate max-w-full"
              style={{
                backgroundColor: qcColors.chipBg,
                color: qcColors.text1,
                borderRadius: "4px",
              }}
            >
              {chip}
            </span>
          ))}

          {lockOfferLabel && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-extrabold"
              style={{
                backgroundColor: qcColors.limeChipBg,
                color: qcColors.limeChipText,
                borderRadius: "4px",
              }}
            >
              <Lock className="w-2.5 h-2.5" />
              {lockOfferLabel}
            </span>
          )}
        </div>
      </Link>
    </div>
  );
}
