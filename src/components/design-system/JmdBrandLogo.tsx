import React from "react";
import { ShoppingBag } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface JmdBrandLogoProps {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
}

export function JmdBrandLogo({
  size = "md",
  inverted = false,
}: JmdBrandLogoProps) {
  const iconBox =
    size === "lg" ? "w-10 h-10" : size === "sm" ? "w-7 h-7" : "w-8 h-8";
  const iconSize = size === "lg" ? "w-5 h-5" : size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const textSize =
    size === "lg" ? "text-[26px]" : size === "sm" ? "text-[18px]" : "text-[22px]";

  return (
    <span
      className="inline-flex items-center gap-2 select-none"
      style={{ fontFamily: jmdTypography.fontFamily }}
    >
      <span
        className={`${iconBox} inline-flex items-center justify-center`}
        style={{
          backgroundColor: inverted ? jmdColors.white : jmdColors.primaryBlack,
          color: inverted ? jmdColors.primaryBlack : jmdColors.white,
          borderRadius: jmdRadii.xs,
        }}
      >
        <ShoppingBag className={iconSize} strokeWidth={2.4} />
      </span>
      <span
        className={`${textSize} font-extrabold tracking-tight`}
        style={{ color: inverted ? jmdColors.white : jmdColors.primaryBlack }}
      >
        jmdcart
      </span>
    </span>
  );
}
