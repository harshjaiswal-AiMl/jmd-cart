"use client";

import React from "react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";
import { InfoChip } from "./InfoChip";

export interface TimelineStage {
  id: string;
  label: string;
  timestamp?: string | null;
  status: "completed" | "active" | "pending";
  icon?: React.ReactNode;
  etaText?: string | null;
}

export interface StatusTimelineProps {
  stages: TimelineStage[];
}

export function StatusTimeline({ stages }: StatusTimelineProps) {
  return (
    <div
      className="space-y-4"
      style={{ fontFamily: jmdTypography.fontFamily }}
    >
      {stages.map((stage) => {
        const isPending = stage.status === "pending";
        return (
          <div
            key={stage.id}
            className="flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 shrink-0 flex items-center justify-center"
                style={{
                  backgroundColor: isPending
                    ? jmdColors.surfaceGreyAlt
                    : jmdColors.surfaceGrey,
                  color: isPending
                    ? jmdColors.textMuted
                    : jmdColors.primaryBlack,
                  borderRadius: jmdRadii.sm,
                }}
              >
                {stage.icon || (
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: isPending
                        ? "#D1D5DB"
                        : jmdColors.primaryBlack,
                    }}
                  />
                )}
              </div>

              <div className="min-w-0">
                <p
                  className="text-[14px] font-bold leading-tight truncate"
                  style={{
                    color: isPending
                      ? jmdColors.textMuted
                      : jmdColors.textPrimary,
                  }}
                >
                  {stage.label}
                </p>
                {stage.timestamp && (
                  <p
                    className="text-[12px] mt-0.5 tabular-nums"
                    style={{ color: jmdColors.textSecondary }}
                  >
                    {stage.timestamp}
                  </p>
                )}
              </div>
            </div>

            {stage.etaText && <InfoChip label={stage.etaText} />}
          </div>
        );
      })}
    </div>
  );
}
