import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Core Futura-inspired architectural palette (Light Stone + Pitch Black + Warm Amber Gold)
        canvas: {
          DEFAULT: "#E6E6E5",
          soft: "#EFEFEE",
          deep: "#DCDCD9",
          pure: "#F7F7F5",
        },
        ink: {
          DEFAULT: "#070707",
          soft: "#1E1E1E",
          muted: "#575755",
          dim: "#82827F",
        },
        "amber-brand": {
          DEFAULT: "#F5A623",
          bright: "#FFBE2E",
          light: "#FFD970",
          deep: "#D48406",
          subtle: "rgba(245, 166, 35, 0.14)",
        },
        // Status colors tuned for crisp legibility on light architectural surfaces
        status: {
          confirmed: "#B87800",
          unclear: "#1D4ED8",
          missing: "#B4232C",
        },
        // Backwards-compatible semantic aliases so existing components stay cohesive
        obsidian: {
          DEFAULT: "#E6E6E5",
          deep: "#EFEFEE",
          elevated: "#F7F7F5",
        },
        charcoal: {
          DEFAULT: "#DCDCD9",
          soft: "#D1D1CE",
          border: "#C4C4C0",
        },
        champagne: {
          DEFAULT: "#D98A00",
          light: "#B87400",
          muted: "#8C5800",
          subtle: "rgba(245, 166, 35, 0.14)",
        },
        ivory: {
          DEFAULT: "#070707",
          muted: "#3F3F3D",
          dim: "#686865",
        },
        slate: {
          muted: "#5C5C59",
          subtle: "#82827F",
        },
        electric: {
          DEFAULT: "#1D4ED8",
          soft: "#1E40AF",
          subtle: "rgba(29, 78, 216, 0.1)",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Inter"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      letterSpacing: {
        editorial: "0.18em",
        wordmark: "0.04em",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        wipeReveal: {
          "0%": { clipPath: "inset(0 0 100% 0)" },
          "100%": { clipPath: "inset(0 0 0% 0)" },
        },
        shutterOut: {
          "0%": { transform: "scaleY(1)", opacity: "1" },
          "100%": { transform: "scaleY(0)", opacity: "0" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseAmber: {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(245, 166, 35, 0.35)" },
          "50%": { boxShadow: "0 0 22px 2px rgba(245, 166, 35, 0.25)" },
        },
      },
      animation: {
        "fade-up": "fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both",
        "wipe-reveal": "wipeReveal 0.8s cubic-bezier(0.22, 1, 0.36, 1) both",
        "shutter-out": "shutterOut 0.85s cubic-bezier(0.76, 0, 0.24, 1) forwards",
        "float-slow": "floatSlow 7s ease-in-out infinite",
        "pulse-amber": "pulseAmber 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
