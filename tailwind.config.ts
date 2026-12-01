import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0C0D0E",
        foreground: "#F4F4F5",
        surface: {
          DEFAULT: "#141518",
          subtle: "#101113",
          elevated: "#1A1B1F",
          hover: "#222429",
          active: "#2A2D33",
        },
        border: {
          DEFAULT: "#23252A",
          muted: "#1A1C20",
          strong: "#33363E",
        },
        muted: {
          DEFAULT: "#27292F",
          foreground: "#A1A1AA",
        },
        // Flat Muted Accent Colors
        brand: {
          teal: {
            DEFAULT: "#14B8A6",
            muted: "#0F766E",
            surface: "#0D2E2B",
            text: "#5EEAD4",
          },
          amber: {
            DEFAULT: "#F59E0B",
            muted: "#B45309",
            surface: "#38230B",
            text: "#FCD34D",
          },
          violet: {
            DEFAULT: "#8B5CF6",
            muted: "#6D28D9",
            surface: "#2A1B4E",
            text: "#C4B5FD",
          },
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
};
export default config;
