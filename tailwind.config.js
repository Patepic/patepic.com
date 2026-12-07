const color = (name) => `color-mix(in srgb, var(--${name}) calc(<alpha-value> * 100%), transparent)`;

module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./index.html"],
  theme: {
    borderRadius: {
      none: "0px",
      sm: "3px",
      md: "4px",
      lg: "4px",
      full: "9999px",
    },
    extend: {
      fontFamily: {
        display: ['"Zen Maru Gothic Display"', "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ['"Zen Maru Gothic"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      // the site's palette, plus the names the select menu was built with
      colors: {
        "mint-light": color("mint-light"),
        pink: color("pink"),
        jade: color("jade"),
        background: color("white"),
        popover: { DEFAULT: color("white"), foreground: color("text") },
        muted: { foreground: color("sage") },
        accent: { foreground: color("forest") },
        input: color("sage-soft"),
        ring: color("jade"),
      },
    },
  },
};
