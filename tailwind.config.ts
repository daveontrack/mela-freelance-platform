import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: "#c9a86a",
          light: "#e6cca0",
          dim: "#b08d55",
        },
        cream: {
          DEFAULT: "#f4f1ea",
          dim: "#d9d4c7",
        },
        ink: {
          DEFAULT: "#f4f1ea",
        },
        bone: {
          DEFAULT: "#d9d4c7",
        },
        ember: {
          DEFAULT: "#b08d55",
        },
        abyss: {
          950: "#020203",
          900: "#050407",
          800: "#06060a",
          700: "#0a0a0c",
          600: "#0f0f12",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.6s ease-out both",
        "fade-up": "fade-up 0.8s cubic-bezier(0.2,0.7,0.2,1) both",
      },
    },
  },
  plugins: [],
};

export default config;
