/**
 * ONE OS V3 — Tailwind preset. Reads the CSS variables in tokens.css, so Light/Dark and the
 * per-workspace accent (data-workspace="…") switch without extra classes.
 *
 * Usage (tailwind.config.js):  presets: [require("./design/one-os-v3/tailwind.preset.js")]
 * and import design/one-os-v3/tokens.css once in your global stylesheet.
 */
const v = (name) => `var(--one-${name})`;

module.exports = {
  theme: {
    extend: {
      colors: {
        canvas: v("canvas"),
        card: v("card"),
        inset: v("inset"),
        "ink-soft": v("ink-soft"),
        deep: v("deep"),
        "fixed-dark": v("fixed-dark"),
        line: v("line"),
        text: { DEFAULT: v("text"), secondary: v("text-secondary"), "on-accent": v("on-accent"), "on-deep": v("on-deep"), "on-primary": v("on-primary") },
        accent: { DEFAULT: v("accent"), soft: v("accent-soft") },
        hq: { DEFAULT: v("hq"), soft: v("hq-soft") },
        nivixpe: { DEFAULT: v("nivixpe"), soft: v("nivixpe-soft") },
        jetsetterss: { DEFAULT: v("jetsetterss"), soft: v("jetsetterss-soft") },
        vimex: { DEFAULT: v("vimex"), soft: v("vimex-soft") },
        dine: { DEFAULT: v("dine"), soft: v("dine-soft") },
        personal: { DEFAULT: v("personal"), soft: v("personal-soft") },
        good: { DEFAULT: v("good"), soft: v("good-soft") },
        info: { DEFAULT: v("info"), soft: v("info-soft") },
        warning: { DEFAULT: v("warning"), soft: v("warning-soft") },
        critical: { DEFAULT: v("critical"), soft: v("critical-soft") },
      },
      fontFamily: { sans: ["Outfit", "system-ui", "sans-serif"] },
      fontSize: {
        display: ["64px", { lineHeight: "1", letterSpacing: "-0.03em" }],
        heading: ["32px", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        metric: ["32px", { lineHeight: "1.05", letterSpacing: "-0.02em" }],
        title: ["24px", { lineHeight: "1.2", letterSpacing: "-0.01em" }],
        body: ["14px", { lineHeight: "1.45" }],
        caption: ["12px", { lineHeight: "1.4" }],
        micro: ["10px", { lineHeight: "1.3", letterSpacing: "0.02em" }],
      },
      spacing: { rail: "96px", "rail-tablet": "80px" },
      borderRadius: { card: "28px", "card-compact": "24px", inner: "20px", tile: "18px", input: "16px" },
      transitionDuration: { navigate: "250ms" },
      boxShadow: { focus: v("focus-ring") },
      screens: { tablet: "768px", desktop: "1280px", wide: "1440px" },
    },
  },
};
