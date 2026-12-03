import React from "react";
import { qcColors, qcRadii } from "@/design-system/video-tokens";

export function ShimmerBox({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`animate-pulse ${className}`}
      style={{
        backgroundColor: qcColors.imageBg,
        borderRadius: qcRadii.card,
        ...style,
      }}
    />
  );
}

export function ProductRailSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="flex gap-2.5 overflow-hidden px-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-[116px] shrink-0 p-1.5 space-y-2 border"
          style={{
            borderColor: qcColors.border,
            borderRadius: qcRadii.card,
            backgroundColor: qcColors.bgApp,
          }}
        >
          <ShimmerBox className="w-full h-[100px]" />
          <ShimmerBox className="w-12 h-2.5" />
          <ShimmerBox className="w-16 h-3.5" />
          <ShimmerBox className="w-full h-6" />
        </div>
      ))}
    </div>
  );
}
