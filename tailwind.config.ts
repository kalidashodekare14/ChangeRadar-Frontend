import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/ui/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/shared/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/layouts/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
          hover: "var(--primary-hover)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
          hover: "var(--secondary-hover)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
          hover: "var(--destructive-hover)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
          hover: "var(--accent-hover)",
        },
        diff: {
          added: {
            fg: "var(--diff-added-fg)",
            bg: "var(--diff-added-bg)",
            border: "var(--diff-added-border)",
          },
          removed: {
            fg: "var(--diff-removed-fg)",
            bg: "var(--diff-removed-bg)",
            border: "var(--diff-removed-border)",
          },
          modified: {
            fg: "var(--diff-modified-fg)",
            bg: "var(--diff-modified-bg)",
            border: "var(--diff-modified-border)",
          },
          structural: {
            fg: "var(--diff-structural-fg)",
            bg: "var(--diff-structural-bg)",
            border: "var(--diff-structural-border)",
          },
        },
        status: {
          queued: { fg: "var(--status-queued-fg)", bg: "var(--status-queued-bg)" },
          processing: { fg: "var(--status-processing-fg)", bg: "var(--status-processing-bg)" },
          completed: { fg: "var(--status-completed-fg)", bg: "var(--status-completed-bg)" },
          failed: { fg: "var(--status-failed-fg)", bg: "var(--status-failed-bg)" },
          cancelled: { fg: "var(--status-cancelled-fg)", bg: "var(--status-cancelled-bg)" },
        },
        severity: {
          low: { fg: "var(--severity-low-fg)", bg: "var(--severity-low-bg)" },
          medium: { fg: "var(--severity-medium-fg)", bg: "var(--severity-medium-bg)" },
          high: { fg: "var(--severity-high-fg)", bg: "var(--severity-high-bg)" },
          critical: { fg: "var(--severity-critical-fg)", bg: "var(--severity-critical-bg)" },
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};

export default config;