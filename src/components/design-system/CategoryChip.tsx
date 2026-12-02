"use client";

import React from "react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface CategoryChipProps {
  label: string;
  icon?: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
}

export function CategoryChip({
  label,
  icon,
  selected = false,
  onClick,
}: CategoryChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-2 shrink-0 text-[13px] font-semibold transition-all active:scale-95"
      style={{
        fontFamily: jmdTypography.fontFamily,
        backgroundColor: selected ? jmdColors.primaryBlack : jmdColors.surfaceGrey,
        color: selected ? jmdColors.white : jmdColors.textPrimary,
        borderRadius: jmdRadii.sm,
      }}
    >
      {icon && <span className="text-[15px] leading-none">{icon}</span>}
      <span>{label}</span>
    </button>
  );
}
