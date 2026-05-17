import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        board: {
          950: "#05070d",
          900: "#080c14",
          850: "#0b111c",
          800: "#101827",
          700: "#172033",
          600: "#243149"
        },
        signal: {
          cyan: "#35d5ff",
          green: "#7ef0a2",
          amber: "#f6c65b",
          red: "#ff6b7a",
          violet: "#9d8cff"
        }
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(53, 213, 255, 0.18), 0 0 32px rgba(53, 213, 255, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
