import type { Config } from "tailwindcss";

/**
 * Approved design language (see the product spec):
 * warm ivory backgrounds, white surfaces, deep charcoal navigation,
 * plum primary brand colour, coral operational actions, sage success
 * states, muted amber warnings, restrained blue informational accents.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: "#fdfaf4",
          100: "#f7f1e6",
          200: "#ece2d2",
        },
        charcoal: {
          700: "#2a2a2e",
          800: "#1c1c20",
          900: "#131316",
        },
        plum: {
          50: "#faf4f7",
          100: "#f3e4ee",
          200: "#e2c6da",
          300: "#d0a0c0",
          400: "#bb74a6",
          500: "#9e4f88",
          600: "#7e3a6e",
          700: "#623055",
          800: "#4a2240",
          900: "#381828",
        },
        coral: {
          500: "#f26d5a",
          600: "#e14b36",
        },
        sage: {
          500: "#7fa382",
          600: "#5e7f62",
        },
        ambermark: {
          500: "#d69a2d",
          600: "#b87722",
        },
        infoblue: {
          500: "#4b6fa8",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(20, 16, 12, 0.06), 0 4px 12px rgba(20, 16, 12, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
