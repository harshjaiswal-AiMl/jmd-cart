import React from "react";
import { qcColors, qcTypography } from "@/design-system/video-tokens";

export interface BrandLogoProps {
  variant?: "full" | "mark" | "white";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandLogo({
  variant = "full",
  size = "md",
  className = "",
}: BrandLogoProps) {
  const imgSize = size === "lg" ? 40 : size === "sm" ? 26 : 32;
  const textClass =
    size === "lg"
      ? "text-[24px] font-extrabold"
      : size === "sm"
        ? "text-[16px] font-extrabold"
        : "text-[20px] font-extrabold";

  const textColor = variant === "white" ? "#FFFFFF" : qcColors.text1;

  return (
    <span
      className={`inline-flex items-center gap-2 select-none ${className}`}
      style={{ fontFamily: qcTypography.fontFamily }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/jmd-cart-logo.png"
        alt="JMD Cart"
        width={imgSize}
        height={imgSize}
        className="object-contain rounded-lg shrink-0"
        style={{ width: imgSize, height: imgSize }}
      />
      {variant !== "mark" && (
        <span
          className={`${textClass} tracking-tight`}
          style={{ color: textColor }}
        >
          JMD<span style={{ color: variant === "white" ? "#D9F5FF" : qcColors.primaryBlue }}>Cart</span>
        </span>
      )}
    </span>
  );
}
