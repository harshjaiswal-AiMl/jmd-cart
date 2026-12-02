"use client";

import React from "react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export type FulfillmentMode = "delivery" | "pickup";

export interface SegmentedToggleProps {
  value: FulfillmentMode;
  onChange: (mode: FulfillmentMode) => void;
  options?: Array<{ value: FulfillmentMode; label: string }>;
}

export function SegmentedToggle({
  value,
  onChange,
  options = [
    { value: "delivery", label: "Delivery" },
    { value: "pickup", label: "Pickup" },
  ],
}: SegmentedToggleProps) {
  return (
    <div
      role="tablist"
      aria-label="Fulfillment Mode"
      className="inline-flex items-center p-1"
      style={{
        backgroundColor: "rgba(255,255,255,0.14)",
        borderRadius: jmdRadii.pill,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      {options.map((opt) => {
        const selected = value === opt.value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onChange(opt.value)}
            className="min-h-[34px] px-4 text-[13px] font-bold transition-all"
            style={{
              borderRadius: jmdRadii.pill,
              backgroundColor: selected ? jmdColors.white : "transparent",
              color: selected ? jmdColors.primaryBlack : "rgba(255,255,255,0.78)",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
