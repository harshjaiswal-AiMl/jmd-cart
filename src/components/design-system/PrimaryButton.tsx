"use client";

import React from "react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface PrimaryButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  trailingIcon?: React.ReactNode;
  loading?: boolean;
  variant?: "black" | "outline";
}

export function PrimaryButton({
  label,
  trailingIcon,
  loading = false,
  disabled,
  variant = "black",
  className = "",
  style,
  ...rest
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;
  const isBlack = variant === "black";

  return (
    <button
      disabled={isDisabled}
      className={`w-full min-h-[52px] px-5 flex items-center justify-center gap-2 font-bold text-[15px] transition-transform active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
      style={{
        fontFamily: jmdTypography.fontFamily,
        backgroundColor: isBlack ? jmdColors.primaryBlack : jmdColors.white,
        color: isBlack ? jmdColors.white : jmdColors.primaryBlack,
        borderRadius: jmdRadii.md,
        border: isBlack ? "none" : `1.5px solid ${jmdColors.borderSubtle}`,
        ...style,
      }}
      {...rest}
    >
      {loading ? (
        <span
          className="w-4 h-4 rounded-full border-2 animate-spin"
          style={{
            borderColor: isBlack
              ? "rgba(255,255,255,0.3)"
              : "rgba(11,11,11,0.2)",
            borderTopColor: isBlack ? jmdColors.white : jmdColors.primaryBlack,
          }}
        />
      ) : (
        <>
          <span>{label}</span>
          {trailingIcon && <span className="inline-flex items-center">{trailingIcon}</span>}
        </>
      )}
    </button>
  );
}
