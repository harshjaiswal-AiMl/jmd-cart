"use client";

import React from "react";
import { Clock } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface InfoChipProps {
  label: string;
  icon?: React.ReactNode;
  variant?: "subtle" | "dark";
}

export function InfoChip({
  label,
  icon,
  variant = "subtle",
}: InfoChipProps) {
  const isDark = variant === "dark";
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-bold tabular-nums shrink-0"
      style={{
        fontFamily: jmdTypography.fontFamily,
        backgroundColor: isDark ? "rgba(255,255,255,0.14)" : jmdColors.surfaceGrey,
        color: isDark ? jmdColors.white : jmdColors.textPrimary,
        borderRadius: jmdRadii.pill,
      }}
    >
      {icon || <Clock className="w-3.5 h-3.5" />}
      <span>{label}</span>
    </span>
  );
}
