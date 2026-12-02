"use client";

import React from "react";
import { Search, X } from "lucide-react";
import { jmdColors, jmdRadii, jmdTypography } from "@/design-system/tokens";

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  onFocus?: () => void;
  placeholder?: string;
  readOnly?: boolean;
  onClick?: () => void;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onFocus,
  placeholder = "Search products...",
  readOnly = false,
  onClick,
}: SearchBarProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      onClick={onClick}
      className="w-full min-h-[46px] px-4 flex items-center gap-2.5"
      style={{
        backgroundColor: jmdColors.white,
        borderRadius: jmdRadii.md,
        fontFamily: jmdTypography.fontFamily,
      }}
    >
      <Search
        className="w-[18px] h-[18px] shrink-0"
        style={{ color: jmdColors.primaryBlack }}
      />
      <input
        type="search"
        value={value}
        readOnly={readOnly}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full bg-transparent text-[14px] font-medium outline-none placeholder:text-gray-400"
        style={{ color: jmdColors.textPrimary }}
      />
      {value && !readOnly && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="p-1 rounded-full hover:bg-gray-100"
          style={{ color: jmdColors.textSecondary }}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </form>
  );
}
