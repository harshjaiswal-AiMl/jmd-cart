/**
 * jmdcart Design System Tokens
 * Extracted from ref-1, ref-2, ref-3, ref-4 (minimal high-contrast monochrome + soft surfaces).
 */

export const jmdColors = {
  // Core surfaces & ink
  primaryBlack: "#0B0B0B",
  primaryBlackHover: "#1F1F1F",
  white: "#FFFFFF",
  surfaceGrey: "#F2F2F2",
  surfaceGreyAlt: "#F7F7F7",
  borderSubtle: "#E5E5E5",
  textPrimary: "#0B0B0B",
  textSecondary: "#6B7280",
  textMuted: "#9CA3AF",

  // Semantic accents from reference screens
  discountBadgeBg: "#FBE9A6",
  discountBadgeText: "#1F1A06",
  popularBadgeBg: "#DCFCE7",
  popularBadgeText: "#166534",
  struckPriceGreen: "#5A8F69",
  heartRed: "#EF4444",
  mapOnlineGreen: "#22C55E",
  mapPulseRing: "rgba(34, 197, 94, 0.25)",
  dangerRed: "#DC2626",
  dangerBg: "#FEE2E2",
} as const;

export const jmdRadii = {
  xs: "8px",
  sm: "12px",
  md: "16px",
  lg: "20px",
  xl: "24px",
  "2xl": "28px",
  pill: "9999px",
} as const;

export const jmdSpacing = {
  xs: "4px",
  sm: "8px",
  md: "12px",
  lg: "16px",
  xl: "20px",
  "2xl": "24px",
  "3xl": "32px",
} as const;

export const jmdTypography = {
  fontFamily: 'var(--font-jakarta), "Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  onboardingHeadline: {
    fontSize: "30px",
    lineHeight: "34px",
    fontWeight: "900",
    letterSpacing: "-0.02em",
    textTransform: "uppercase" as const,
  },
  screenTitle: {
    fontSize: "18px",
    lineHeight: "24px",
    fontWeight: "700",
  },
  sheetHeading: {
    fontSize: "22px",
    lineHeight: "28px",
    fontWeight: "800",
    letterSpacing: "-0.01em",
  },
  priceLarge: {
    fontSize: "24px",
    lineHeight: "28px",
    fontWeight: "800",
  },
  priceCard: {
    fontSize: "15px",
    lineHeight: "20px",
    fontWeight: "800",
  },
  body: {
    fontSize: "14px",
    lineHeight: "20px",
    fontWeight: "400",
  },
  caption: {
    fontSize: "12px",
    lineHeight: "16px",
    fontWeight: "500",
  },
} as const;

export const jmdTokens = {
  colors: jmdColors,
  radii: jmdRadii,
  spacing: jmdSpacing,
  typography: jmdTypography,
} as const;
