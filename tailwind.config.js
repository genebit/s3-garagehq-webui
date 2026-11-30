/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Geist Variable'", "Inter", "system-ui", "sans-serif"],
        mono: [
          "'Geist Mono Variable'",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      fontSize: {
        // Compact UI scale: 11 meta, 12 badges, 13 nav/buttons/cells, 14 inputs.
        "2xs": ["11px", "16px"],
        "13": ["13px", "20px"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Coolify-style surface ladder (see styles.css).
        canvas: "var(--ui-canvas)",
        panel: "var(--ui-panel)",
        sidebar: "var(--ui-sidebar)",
        "card-outer": "var(--ui-card-outer)",
        "card-line": "var(--ui-card-border)",
        well: "var(--ui-well)",
        "well-line": "var(--ui-well-border)",
        control: "var(--ui-control)",
        "control-line": "var(--ui-control-border)",
        menu: "var(--ui-menu)",
        "menu-line": "var(--ui-menu-border)",
        "row-hover": "var(--ui-row-hover)",
        divider: "var(--ui-divider)",
        chrome: "var(--ui-chrome-border)",
        log: "var(--ui-log)",
        fg: {
          DEFAULT: "var(--ui-fg)",
          dim: "var(--ui-fg-dim)",
          faint: "var(--ui-fg-faint)",
        },
        success: "var(--ui-success)",
        warning: "var(--ui-warning)",
        error: "var(--ui-error)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        card: "var(--ui-card-shadow)",
        well: "var(--ui-well-shadow)",
        menu: "var(--ui-menu-shadow)",
        modal: "var(--ui-modal-shadow)",
      },
      transitionTimingFunction: {
        "ui-out": "var(--ui-ease-out)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
