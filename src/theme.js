/**
 * Brain Games — Design System
 *
 * Centralised color tokens, spacing scale, typography sizes,
 * and shared style generators for the dark-mode premium UI.
 */

export const COLORS = {
  /* ── Backgrounds ─────────────────────────── */
  bg: "#0F1117",
  surface: "#1A1D27",
  surfaceBright: "#242836",
  surfaceOverlay: "rgba(26, 29, 39, 0.92)",

  /* ── Borders ─────────────────────────────── */
  border: "#2E3344",
  borderBright: "#3D4460",

  /* ── Text ────────────────────────────────── */
  textPrimary: "#F0F0F5",
  textSecondary: "#8B90A5",
  textMuted: "#555B73",

  /* ── Accents ─────────────────────────────── */
  accent: "#6C5CE7",
  accentLight: "#A855F7",

  /* ── Feedback ────────────────────────────── */
  success: "#10B981",
  successSoft: "#10B98126",
  danger: "#EF4444",
  dangerSoft: "#EF444426",
  warning: "#F59E0B",
  warningSoft: "#F59E0B26",
};

/** Per-game accent colours (used in cards, headers, modals). */
export const GAME_ACCENTS = {
  "water-sort": "#0EA5E9",
  cognitive: "#A855F7",
  "n-back": "#F97316",
  "speed-math": "#10B981",
  "pattern-matrix": "#EC4899",
};

/** Spacing scale (4-pt grid) */
export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
};

/** Consistent border-radii */
export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

/** Typography presets (sizes + weights) */
export const TYPE = {
  mega: { fontSize: 34, fontWeight: "900", letterSpacing: -0.6 },
  h1: { fontSize: 26, fontWeight: "800", letterSpacing: -0.4 },
  h2: { fontSize: 22, fontWeight: "800" },
  h3: { fontSize: 18, fontWeight: "800" },
  body: { fontSize: 15, fontWeight: "500" },
  bodySm: { fontSize: 13, fontWeight: "600" },
  caption: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6 },
  label: { fontSize: 13, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.4 },
};

/* ── Shared style helpers ────────────────── */

export function cardStyle(accentColor) {
  return {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACE.lg,
    ...(accentColor
      ? { borderLeftWidth: 3, borderLeftColor: accentColor }
      : {}),
  };
}

export function pillStyle(bg = COLORS.surfaceBright) {
  return {
    alignItems: "center",
    backgroundColor: bg,
    borderRadius: RADII.full,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
  };
}

export function buttonStyle(bg = COLORS.accent) {
  return {
    alignItems: "center",
    backgroundColor: bg,
    borderRadius: RADII.md,
    justifyContent: "center",
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md + 2,
  };
}

export function outlineButtonStyle() {
  return {
    alignItems: "center",
    backgroundColor: "transparent",
    borderColor: COLORS.borderBright,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    justifyContent: "center",
    paddingHorizontal: SPACE.xl,
    paddingVertical: SPACE.md + 2,
  };
}
