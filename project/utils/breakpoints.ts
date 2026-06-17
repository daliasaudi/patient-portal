/** Shared viewport breakpoints (px) — align with common device widths. */
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 900,
  xl: 1024,
} as const;

/** Max content widths for centered layouts. */
export const CONTENT_MAX = {
  shell: 1280,
  auth: 620,
  authForm: 520,
  onboarding: 640,
  onboardingNarrow: 560,
  chat: 900,
  modal: 560,
  glucose: 960,
} as const;

export type BreakpointKey = keyof typeof BREAKPOINTS;
