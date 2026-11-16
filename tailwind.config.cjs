// Every value here points at a token in src/redesign/styles/tokens.css.
// Colours are plain hex tokens mixed with transparency, so opacity
// modifiers (bg-primary/10) still work and the accent is one swappable value.
const tone = (token) => `color-mix(in srgb, var(${token}) calc(<alpha-value> * 100%), transparent)`;
const size = (token, lineHeight, tracking) => [`var(${token})`, tracking ? { lineHeight, letterSpacing: tracking } : lineHeight];

module.exports = {
  blocklist: ["overline"],
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/redesign/**/*.{js,jsx,ts,tsx}",
    "./src/help/**/*.{js,jsx,ts,tsx}",
    "./src/preview/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--upet-font-sans)"],
        serif: ["var(--upet-font-serif)"],
        display: ["var(--upet-font-serif)"],
        mono: ["var(--upet-font-mono)"],
      },
      fontSize: {
        xs: size("--upet-text-xs", "1rem", "0.01em"),
        sm: size("--upet-text-sm", "1.25rem"),
        base: size("--upet-text-base", "1.5rem"),
        lg: size("--upet-text-lg", "1.75rem"),
        xl: size("--upet-text-xl", "1.875rem"),
        "2xl": size("--upet-text-2xl", "2.125rem", "-0.01em"),
        "3xl": size("--upet-text-3xl", "2.625rem", "-0.015em"),
        "4xl": size("--upet-text-4xl", "3.25rem", "-0.02em"),
        "5xl": size("--upet-text-5xl", "4.125rem", "-0.025em"),
        "6xl": size("--upet-text-6xl", "5.25rem", "-0.03em"),
      },
      borderRadius: {
        sm: "var(--upet-radius-sm)",
        md: "var(--upet-radius-md)",
        lg: "var(--upet-radius-lg)",
        xl: "var(--upet-radius-xl)",
      },
      maxWidth: { page: "var(--upet-page-max)" },
      spacing: { header: "var(--upet-header-h)", rail: "var(--upet-rail-w)", gutter: "var(--upet-gutter)" },
      colors: {
        background: tone("--upet-bg"),
        foreground: tone("--upet-text"),
        surface: {
          DEFAULT: tone("--upet-surface"),
          raised: tone("--upet-surface-raised"),
          sunken: tone("--upet-surface-sunken"),
        },
        line: { DEFAULT: tone("--upet-line"), strong: tone("--upet-line-strong") },
        faint: tone("--upet-text-faint"),
        success: tone("--upet-success"),
        warning: tone("--upet-warning"),
        danger: tone("--upet-danger"),
        // shadcn-compatible names used by the Radix primitives
        card: { DEFAULT: tone("--upet-surface"), foreground: tone("--upet-text") },
        popover: { DEFAULT: tone("--upet-surface-raised"), foreground: tone("--upet-text") },
        primary: { DEFAULT: tone("--upet-accent"), foreground: tone("--upet-accent-ink") },
        secondary: { DEFAULT: tone("--upet-surface-raised"), foreground: tone("--upet-text") },
        muted: { DEFAULT: tone("--upet-surface-raised"), foreground: tone("--upet-text-muted") },
        accent: { DEFAULT: tone("--upet-surface-raised"), foreground: tone("--upet-text") },
        destructive: { DEFAULT: tone("--upet-danger"), foreground: tone("--upet-accent-ink") },
        border: tone("--upet-line"),
        input: tone("--upet-line-strong"),
        ring: tone("--upet-accent"),
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
