"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  User,
  Search,
  ClipboardEdit,
  Bookmark,
  ArrowUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  qcColors,
  qcRadii,
  qcHeaderThemes,
  HeaderThemeKey,
  qcTypography,
} from "@/design-system/video-tokens";

const PLACEHOLDER_TERMS = [
  "Atta & Rice",
  "Cold Drinks",
  "Fresh Vegetables",
  "Cookies",
  "Healthy Snacks",
  "Coffee",
  "Namkeen",
  "Masalas",
  "Fresh Cake",
  "Tea",
  "Oils & Ghee",
  "Baby Care",
];

export interface AppHeaderProps {
  etaText: string; // e.g. "10 mins" or "11 mins"
  addressLabel: string; // e.g. "Home" or "Saharsa"
  addressText: string;
  themeKey: HeaderThemeKey;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onSearchClick?: () => void;
  onLocationClick?: () => void;
  readOnlySearch?: boolean;
}

export function AppHeader({
  etaText,
  addressLabel,
  addressText,
  themeKey,
  searchQuery = "",
  onSearchChange,
  onSearchClick,
  onLocationClick,
  readOnlySearch = false,
}: AppHeaderProps) {
  const [scrolledDown, setScrolledDown] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDER_TERMS.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolledDown(y > 64);
      setShowBackToTop(y > 600);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeTheme = scrolledDown ? qcHeaderThemes.white : qcHeaderThemes[themeKey];

  return (
    <>
      <header
        className="sticky top-0 z-30 transition-all duration-300"
        style={{
          fontFamily: qcTypography.fontFamily,
          background: scrolledDown
            ? "rgba(255, 255, 255, 0.92)"
            : activeTheme.bg,
          backdropFilter: scrolledDown ? "blur(12px)" : "none",
          borderBottom: scrolledDown ? `1px solid ${qcColors.border}` : "none",
        }}
      >
        {/* Collapsing ETA + Address + Avatar Row */}
        <AnimatePresence initial={false}>
          {!scrolledDown && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onLocationClick}
                  className="text-left min-w-0 flex-1"
                >
                  <div
                    className="text-[28px] leading-[32px] font-bold tracking-tight transition-colors duration-300"
                    style={{ color: activeTheme.ink }}
                  >
                    {etaText}
                  </div>
                  <div
                    className="flex items-center gap-1 mt-0.5 text-[12px] transition-colors duration-300"
                    style={{ color: activeTheme.ink }}
                  >
                    <span className="font-bold shrink-0">To {addressLabel}:</span>
                    <span className="truncate font-medium opacity-85">
                      {addressText}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                  </div>
                </button>

                <Link
                  href="/store/account"
                  aria-label="Open Account"
                  className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-white transition-transform active:scale-95"
                  style={{ backgroundColor: "#3A3A46" }}
                >
                  <User className="w-5 h-5" strokeWidth={1.75} />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pinned Search Row + Bookmark Square Button */}
        <div className="px-4 py-2.5 flex items-center gap-2">
          <div
            onClick={readOnlySearch ? onSearchClick : undefined}
            className="relative flex-1 h-[48px] bg-white px-3.5 flex items-center gap-2 border"
            style={{
              borderRadius: qcRadii.search,
              borderColor: qcColors.border,
            }}
          >
            {/* Rolling Placeholder */}
            {!searchQuery && (
              <div className="pointer-events-none absolute inset-y-0 left-3.5 right-20 flex items-center overflow-hidden text-[13px] font-medium text-[#6B6B78]">
                <span className="mr-0.5 shrink-0">Search for &apos;</span>
                <div className="relative h-5 flex items-center overflow-hidden flex-1">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={placeholderIdx}
                      initial={{ y: 12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -12, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="block truncate leading-5"
                    >
                      {PLACEHOLDER_TERMS[placeholderIdx]}&apos;
                    </motion.span>
                  </AnimatePresence>
                </div>
              </div>
            )}

            <input
              type="search"
              readOnly={readOnlySearch}
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              aria-label="Search products"
              className="w-full bg-transparent text-[14px] font-medium outline-none text-[#1B1B24]"
            />

            <Search
              className="w-4 h-4 shrink-0"
              strokeWidth={1.75}
              style={{ color: qcColors.text1 }}
            />
            <span
              className="w-[1px] h-5 shrink-0"
              style={{ backgroundColor: qcColors.border }}
            />
            <Link
              href="/store/lists"
              aria-label="Saved shopping lists"
              onClick={(e) => e.stopPropagation()}
              className="p-1 shrink-0"
              style={{ color: qcColors.text1 }}
            >
              <ClipboardEdit className="w-4 h-4" strokeWidth={1.75} />
            </Link>
          </div>

          <Link
            href="/store/wishlist"
            aria-label="Saved items"
            className="w-12 h-12 shrink-0 bg-white flex items-center justify-center transition-colors duration-300"
            style={{
              borderRadius: qcRadii.search,
              border: `1.5px solid ${activeTheme.border}`,
              color: activeTheme.ink,
            }}
          >
            <Bookmark className="w-5 h-5" strokeWidth={1.75} />
          </Link>
        </div>
      </header>

      {/* Floating Back to Top Pill */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 text-[11px] font-bold text-white rounded-full shadow-lg flex items-center gap-1"
            style={{ backgroundColor: qcColors.text1 }}
          >
            <ArrowUp className="w-3.5 h-3.5" />
            Back to top
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
