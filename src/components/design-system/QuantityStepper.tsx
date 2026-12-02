"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 999,
  onChange,
  disabled = false,
}: QuantityStepperProps) {
  return (
    <div
      className="inline-flex items-center gap-3"
      style={{ fontFamily: jmdTypography.fontFamily }}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="w-9 h-9 flex items-center justify-center transition-transform active:scale-90 disabled:opacity-35"
        style={{
          backgroundColor: jmdColors.primaryBlack,
          color: jmdColors.white,
          borderRadius: jmdRadii.xs,
        }}
      >
        <Minus className="w-4 h-4" strokeWidth={2.5} />
      </button>

      <span
        className="min-w-[20px] text-center text-[15px] font-bold tabular-nums"
        style={{ color: jmdColors.textPrimary }}
      >
        {value}
      </span>

      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="w-9 h-9 flex items-center justify-center transition-transform active:scale-90 disabled:opacity-35"
        style={{
          backgroundColor: jmdColors.primaryBlack,
          color: jmdColors.white,
          borderRadius: jmdRadii.xs,
        }}
      >
        <Plus className="w-4 h-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
