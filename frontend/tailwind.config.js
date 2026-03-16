/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        av: {
          primary:   "#6366f1",
          secondary: "#8b5cf6",
          accent:    "#f59e0b",
          token:     "#10b981",
          danger:    "#ef4444",
          surface:   "#13131f",
          surfaceHi: "#1a1a2e",
          bg:        "#0a0a14",
          hw:        "#f97316",
          sw:        "#22d3ee",
          eth:       "#a855f7",
          conn:      "#14b8a6",
          hmi:       "#f472b6",
          ops:       "#60a5fa",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      borderRadius: {
        "4xl": "1.5rem",
      },
      animation: {
        "badge-pop":  "badge-pop 0.5s cubic-bezier(0.34,1.56,0.64,1)",
        "xp-flash":   "xp-flash 0.8s ease-out",
        "node-pulse": "node-pulse 2.5s ease-in-out infinite",
        "fade-up":    "fade-up 0.35s ease-out",
        "float":      "float 3s ease-in-out infinite",
      },
      keyframes: {
        "badge-pop": {
          "0%":   { transform: "scale(0)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "xp-flash": {
          "0%,100%": { opacity: "1" },
          "50%":     { opacity: "0.4" },
        },
        "node-pulse": {
          "0%,100%": { transform: "scale(1)",    opacity: "1"   },
          "50%":     { transform: "scale(1.07)", opacity: "0.85" },
        },
        "fade-up": {
          "0%":   { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "float": {
          "0%,100%": { transform: "translateY(0)" },
          "50%":     { transform: "translateY(-5px)" },
        },
      },
    },
  },
  plugins: [],
};
