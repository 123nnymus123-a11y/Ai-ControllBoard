import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        board: {
          950: "rgb(var(--board-950) / <alpha-value>)",
          900: "rgb(var(--board-900) / <alpha-value>)",
          850: "rgb(var(--board-850) / <alpha-value>)",
          800: "rgb(var(--board-800) / <alpha-value>)",
          700: "rgb(var(--board-700) / <alpha-value>)",
          600: "rgb(var(--board-600) / <alpha-value>)",
        },
        signal: {
          cyan: "rgb(var(--signal-cyan) / <alpha-value>)",
          green: "rgb(var(--signal-green) / <alpha-value>)",
          amber: "rgb(var(--signal-amber) / <alpha-value>)",
          red: "rgb(var(--signal-red) / <alpha-value>)",
          violet: "rgb(var(--signal-violet) / <alpha-value>)",
        },
        accent: semanticScale("--accent"),
        success: semanticScale("--success"),
        warning: semanticScale("--warning"),
        danger: semanticScale("--danger"),
        special: semanticScale("--special"),
        "on-accent": "rgb(var(--on-accent) / <alpha-value>)",
        "on-success": "rgb(var(--on-success) / <alpha-value>)",
        "on-warning": "rgb(var(--on-warning) / <alpha-value>)",
        "on-danger": "rgb(var(--on-danger) / <alpha-value>)",
        "on-special": "rgb(var(--on-special) / <alpha-value>)",
        control: {
          border: "rgb(var(--control-border) / <alpha-value>)",
        },
        focus: "rgb(var(--focus-ring) / <alpha-value>)",
        slate: {
          50: "rgb(var(--slate-50) / <alpha-value>)",
          100: "rgb(var(--slate-100) / <alpha-value>)",
          200: "rgb(var(--slate-200) / <alpha-value>)",
          300: "rgb(var(--slate-300) / <alpha-value>)",
          400: "rgb(var(--slate-400) / <alpha-value>)",
          500: "rgb(var(--slate-500) / <alpha-value>)",
          600: "rgb(var(--slate-600) / <alpha-value>)",
          700: "rgb(var(--slate-700) / <alpha-value>)",
          800: "rgb(var(--slate-800) / <alpha-value>)",
          900: "rgb(var(--slate-900) / <alpha-value>)",
          950: "rgb(var(--slate-950) / <alpha-value>)",
        },
      },
      boxShadow: {
        glow: "0 0 0 1px rgb(var(--signal-cyan) / 0.18), 0 0 32px rgb(var(--signal-cyan) / 0.08)"
      }
    }
  },
  plugins: []
};

function semanticScale(variable: string) {
  const color = `rgb(var(${variable}) / <alpha-value>)`;
  return {
    50: color,
    100: color,
    200: color,
    300: color,
    400: color,
    500: color,
    600: color,
    700: color,
    800: color,
    900: color,
    950: color,
    DEFAULT: color,
  };
}

export default config;
