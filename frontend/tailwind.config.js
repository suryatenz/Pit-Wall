/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        f1red:    { DEFAULT: "#E10600", dark: "#a00400", light: "#ff2a26" },
        f1gold:   { DEFAULT: "#FFD700", dark: "#c9a800", light: "#ffe44d" },
        f1dark:   { DEFAULT: "#08080f", 2: "#0d0d1a", 3: "#12121f", 4: "#1a1a2e" },
        f1glass:  { DEFAULT: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.08)" },
        f1text:   { DEFAULT: "#f0f0f0", muted: "#8a8a9a", dim: "#5a5a6a" },
      },
      fontFamily: {
        racing: ["'Racing Sans One'", "cursive"],
        inter:  ["'Inter'", "sans-serif"],
        mono:   ["'JetBrains Mono'", "monospace"],
      },
      backgroundImage: {
        "hero-grid":  "linear-gradient(rgba(225,6,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(225,6,0,0.04) 1px, transparent 1px)",
        "red-glow":   "radial-gradient(ellipse at center, rgba(225,6,0,0.15) 0%, transparent 70%)",
        "card-shine": "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 50%, rgba(255,255,255,0.02) 100%)",
      },
      animation: {
        "pulse-red":  "pulse-red 2s ease-in-out infinite",
        "float":      "float 6s ease-in-out infinite",
        "shimmer":    "shimmer 2.5s linear infinite",
        "spin-slow":  "spin 8s linear infinite",
        "slide-up":   "slide-up 0.6s ease-out",
        "fade-in":    "fade-in 0.5s ease-out",
        "glow-pulse": "glow-pulse 3s ease-in-out infinite",
      },
      keyframes: {
        "pulse-red": {
          "0%, 100%": { boxShadow: "0 0 20px rgba(225,6,0,0.3)" },
          "50%":       { boxShadow: "0 0 40px rgba(225,6,0,0.6)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":       { transform: "translateY(-12px)" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-200% center" },
          "100%": { backgroundPosition: "200% center" },
        },
        "slide-up": {
          "0%":   { opacity: 0, transform: "translateY(30px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        "fade-in": {
          "0%":   { opacity: 0 },
          "100%": { opacity: 1 },
        },
        "glow-pulse": {
          "0%, 100%": { opacity: 0.4 },
          "50%":       { opacity: 1 },
        },
      },
      backdropBlur: { xs: "2px" },
      boxShadow: {
        "red-glow":  "0 0 30px rgba(225,6,0,0.25), 0 0 60px rgba(225,6,0,0.1)",
        "gold-glow": "0 0 30px rgba(255,215,0,0.2), 0 0 60px rgba(255,215,0,0.08)",
        "glass":     "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)",
        "card":      "0 4px 24px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.05)",
      },
      borderRadius: { "4xl": "2rem" },
    },
  },
  plugins: [],
};
