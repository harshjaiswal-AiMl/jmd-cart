"use client";

import React, { useEffect, useState } from "react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface BannerSlide {
  id: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
}

export interface BannerCarouselProps {
  slides: BannerSlide[];
  onSlideAction?: (slide: BannerSlide) => void;
  autoPlayMs?: number;
}

export function BannerCarousel({
  slides,
  onSlideAction,
  autoPlayMs = 5000,
}: BannerCarouselProps) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [slides.length, autoPlayMs]);

  if (!slides.length) return null;
  const current = slides[active] || slides[0];

  return (
    <div style={{ fontFamily: jmdTypography.fontFamily }}>
      <div
        className="relative w-full h-[148px] overflow-hidden flex items-center justify-between px-5"
        style={{
          borderRadius: jmdRadii.lg,
          backgroundColor: jmdColors.primaryBlack,
        }}
      >
        {current.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.imageUrl}
            alt={current.title}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(11,11,11,0.88) 0%, rgba(11,11,11,0.45) 65%, rgba(11,11,11,0.2) 100%)",
          }}
        />

        <div className="relative z-10 max-w-[60%] space-y-1.5">
          <h3
            className="text-[18px] leading-[22px] font-extrabold"
            style={{ color: jmdColors.white }}
          >
            {current.title}
          </h3>
          {current.subtitle && (
            <p
              className="text-[12px] leading-[16px] line-clamp-2"
              style={{ color: "rgba(255,255,255,0.85)" }}
            >
              {current.subtitle}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSlideAction?.(current)}
          className="relative z-10 min-h-[38px] px-4 text-[13px] font-bold shrink-0 transition-transform active:scale-95"
          style={{
            backgroundColor: jmdColors.white,
            color: jmdColors.primaryBlack,
            borderRadius: jmdRadii.sm,
          }}
        >
          {current.ctaLabel || "Order Now"}
        </button>
      </div>

      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Banner slide ${idx + 1}`}
              onClick={() => setActive(idx)}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: idx === active ? "14px" : "6px",
                backgroundColor:
                  idx === active ? jmdColors.primaryBlack : "#D1D5DB",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
