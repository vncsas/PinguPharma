export const colors = {
  bg: "#F1F3F9",
  surface: "#FFFFFF",
  surfaceAlt: "#F5F7FB",
  card: "#FFFFFF",
  cardAlt: "#F5F7FB",
  border: "#E8EAF0",
  borderStrong: "#D5D9E3",
  text: "#0A0F1E",
  textSoft: "#1F2A44",
  textMuted: "#5B6478",
  textSubtle: "#8A93A6",

  brand: "#0096C7",
  brandDark: "#0077B6",
  brandLight: "#CAF0F8",
  brandSoft: "#E7F5FA",

  primary: "#0096C7",
  primaryText: "#FFFFFF",

  gradStart: "#0096C7",
  gradEnd: "#48CAE4",

  accentOrange: "#F58220",
  accentAmber: "#F5B424",
  accentTeal: "#00B69A",
  accentRose: "#EF4A5F",

  danger: "#EF4A5F",
  dangerSoft: "#FDE8EC",
  success: "#12B76A",
  successSoft: "#D7F5E6",
  warning: "#F5B424",
  warningSoft: "#FDF1D4",
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const typography = {
  display: { fontSize: 28, fontWeight: "700" as const, letterSpacing: -0.5 },
  h1: { fontSize: 22, fontWeight: "700" as const, letterSpacing: -0.3 },
  h2: { fontSize: 18, fontWeight: "600" as const },
  body: { fontSize: 15, fontWeight: "400" as const },
  bodyBold: { fontSize: 15, fontWeight: "600" as const },
  small: { fontSize: 13, fontWeight: "400" as const },
  tiny: { fontSize: 11, fontWeight: "500" as const, letterSpacing: 0.4 },
};
export const shadow = {
  card: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  soft: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  pop: {
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 32,
    elevation: 10,
  },
};
