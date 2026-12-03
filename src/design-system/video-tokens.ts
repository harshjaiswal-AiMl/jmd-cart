/**
 * JMD Cart Quick-Commerce Design Tokens (Video-Faithful Palette & Scale)
 */

export const qcColors = {
  bgApp: "#FFFFFF",
  headerLavender: "#E8E0FE",
  headerIce: "#D9F5FF",
  primaryBlue: "#2F5FD0",
  primaryBlueSoft: "#EEF2FB",
  heroViolet: "#3B21CB",
  dealPurpleDark: "#3B0A6E",
  promoMagenta: "#7B1A8C",
  successGreen: "#1BA672",
  starGreen: "#1E9E5A",
  tileBg: "#E6F0FB",
  chipBg: "#EEF2FB",
  imageBg: "#F4F4F8",
  border: "#E6E6EC",
  text1: "#1B1B24",
  text2: "#6B6B78",
  textMuted: "#9A9AA6",
  deliveryStripMint: "#E6FBF5",
  dangerRed: "#E23744",
  amberBadgeBg: "#FEF3C7",
  amberBadgeText: "#92400E",
  limeChipBg: "#D9F99D",
  limeChipText: "#1A2E05",
  indigoInk: "#312E81",
  tealInk: "#0F766E",
} as const;

export const qcRadii = {
  chip: "8px",
  card: "12px",
  search: "14px",
  tile: "16px",
  sheet: "24px",
  sheetLarge: "28px",
  pill: "9999px",
} as const;

export const qcShadows = {
  soft: "0 1px 3px rgba(0, 0, 0, 0.06)",
  floating: "0 8px 24px rgba(17, 17, 26, 0.12)",
} as const;

export const qcTypography = {
  fontFamily:
    'var(--font-jakarta), "Plus Jakarta Sans", "Poppins", system-ui, -apple-system, sans-serif',
} as const;

export const qcHeaderThemes = {
  lavender: {
    bg: "linear-gradient(180deg, #E8E0FE 0%, #F4F1FF 100%)",
    ink: qcColors.indigoInk,
    border: qcColors.indigoInk,
  },
  ice: {
    bg: "linear-gradient(180deg, #D9F5FF 0%, #EFFBFF 100%)",
    ink: qcColors.tealInk,
    border: qcColors.tealInk,
  },
  white: {
    bg: "linear-gradient(180deg, #FFFFFF 0%, #FFFFFF 100%)",
    ink: qcColors.text1,
    border: qcColors.text1,
  },
} as const;

export type HeaderThemeKey = keyof typeof qcHeaderThemes;
