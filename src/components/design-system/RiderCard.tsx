"use client";

import React from "react";
import { Phone, MessageCircle, User } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface RiderCardProps {
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  onChatClick?: () => void;
}

export function RiderCard({
  name,
  phone,
  avatarUrl,
  onChatClick,
}: RiderCardProps) {
  return (
    <div
      className="w-full p-3.5 flex items-center justify-between gap-3"
      style={{
        fontFamily: jmdTypography.fontFamily,
        backgroundColor: jmdColors.primaryBlack,
        color: jmdColors.white,
        borderRadius: jmdRadii.lg,
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-11 h-11 shrink-0 overflow-hidden flex items-center justify-center"
          style={{
            backgroundColor: "rgba(255,255,255,0.12)",
            borderRadius: jmdRadii.sm,
          }}
        >
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={name}
              className="w-full h-full object-cover"
            />
          ) : (
            <User className="w-5 h-5 text-white/80" />
          )}
        </div>

        <div className="min-w-0">
          <p className="text-[14px] font-bold truncate" style={{ color: jmdColors.white }}>
            {name}
          </p>
          <p
            className="text-[12px] tabular-nums truncate"
            style={{ color: "rgba(255,255,255,0.72)" }}
          >
            {phone || "Phone unavailable"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {phone ? (
          <a
            href={`tel:${phone}`}
            aria-label={`Call ${name}`}
            className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90"
            style={{
              backgroundColor: jmdColors.white,
              color: jmdColors.primaryBlack,
            }}
          >
            <Phone className="w-4 h-4" />
          </a>
        ) : null}

        <button
          type="button"
          onClick={onChatClick}
          aria-label={`Chat with ${name}`}
          className="w-10 h-10 rounded-full flex items-center justify-center transition-transform active:scale-90"
          style={{
            backgroundColor: jmdColors.white,
            color: jmdColors.primaryBlack,
          }}
        >
          <MessageCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
