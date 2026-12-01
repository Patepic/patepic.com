module.exports = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./index.html"],
  theme: {
    borderRadius: {
      none: "0px",
      sm: "3px",
      DEFAULT: "3px",
      md: "4px",
      lg: "4px",
      xl: "6px",
      "2xl": "8px",
      "3xl": "12px",
      full: "9999px",
    },
    extend: {
      lineHeight: {
        relaxed: "round(1.625em, 1px)",
      },
      fontFamily: {
        display: ['"Nunito"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Nunito"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        // the palette, by name
        mint: "color-mix(in srgb, var(--mint) calc(<alpha-value> * 100%), transparent)",
        "mint-light": "color-mix(in srgb, var(--mint-light) calc(<alpha-value> * 100%), transparent)",
        pink: "color-mix(in srgb, var(--pink) calc(<alpha-value> * 100%), transparent)",
        jade: "color-mix(in srgb, var(--jade) calc(<alpha-value> * 100%), transparent)",
        forest: "color-mix(in srgb, var(--forest) calc(<alpha-value> * 100%), transparent)",
        sage: "color-mix(in srgb, var(--sage) calc(<alpha-value> * 100%), transparent)",
        "sage-soft": "color-mix(in srgb, var(--sage-soft) calc(<alpha-value> * 100%), transparent)",
        text: "color-mix(in srgb, var(--text) calc(<alpha-value> * 100%), transparent)",
        white: "color-mix(in srgb, var(--white) calc(<alpha-value> * 100%), transparent)",
        // the shadcn theme tokens
        background: "color-mix(in srgb, var(--white) calc(<alpha-value> * 100%), transparent)",
        foreground: "color-mix(in srgb, var(--text) calc(<alpha-value> * 100%), transparent)",
        primary: { DEFAULT: "color-mix(in srgb, var(--mint) calc(<alpha-value> * 100%), transparent)", foreground: "color-mix(in srgb, var(--forest) calc(<alpha-value> * 100%), transparent)" },
        secondary: { DEFAULT: "color-mix(in srgb, var(--pink) calc(<alpha-value> * 100%), transparent)", foreground: "color-mix(in srgb, var(--forest) calc(<alpha-value> * 100%), transparent)" },
        popover: { DEFAULT: "color-mix(in srgb, var(--white) calc(<alpha-value> * 100%), transparent)", foreground: "color-mix(in srgb, var(--text) calc(<alpha-value> * 100%), transparent)" },
        muted: { DEFAULT: "color-mix(in srgb, var(--mint-pale) calc(<alpha-value> * 100%), transparent)", foreground: "color-mix(in srgb, var(--sage) 100%, transparent)" },
        accent: { DEFAULT: "color-mix(in srgb, var(--mint) calc(<alpha-value> * 100%), transparent)", foreground: "color-mix(in srgb, var(--forest) calc(<alpha-value> * 100%), transparent)" },
        destructive: { DEFAULT: "color-mix(in srgb, var(--forest) calc(<alpha-value> * 100%), transparent)", foreground: "color-mix(in srgb, var(--white) calc(<alpha-value> * 100%), transparent)" },
        border: "color-mix(in srgb, var(--sage-soft) calc(<alpha-value> * 100%), transparent)",
        input: "color-mix(in srgb, var(--sage-soft) calc(<alpha-value> * 100%), transparent)",
        ring: "color-mix(in srgb, var(--jade) calc(<alpha-value> * 100%), transparent)",
      },
      spacing: {
        "4.5": "18px",
        "13": "52px",
      },
      boxShadow: {
        soft: "0 10px 28px -12px color-mix(in srgb, var(--forest) 55%, transparent)",
      },
      keyframes: {
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        shimmer: "shimmer 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
