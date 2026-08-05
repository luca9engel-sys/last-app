/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    // Eigene Skalen statt Tailwind-Defaults — das ist der Punkt,
    // an dem "sieht aus wie jede andere Tailwind-App" aufhört.
    extend: {
      colors: {
        canvas:  "rgb(var(--canvas) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        surfalt: "rgb(var(--surface-alt) / <alpha-value>)",
        recess:  "rgb(var(--recess) / <alpha-value>)",
        edge:    "rgb(var(--edge) / <alpha-value>)",
        edgesoft:"rgb(var(--edge-soft) / <alpha-value>)",
        ink:     "rgb(var(--ink) / <alpha-value>)",
        ink2:    "rgb(var(--ink-2) / <alpha-value>)",
        ink3:    "rgb(var(--ink-3) / <alpha-value>)",
        ink4:    "rgb(var(--ink-4) / <alpha-value>)",
        accent:  "rgb(var(--accent) / <alpha-value>)",
        accenthi:"rgb(var(--accent-hi) / <alpha-value>)",
        catpull: "rgb(var(--cat-pull) / <alpha-value>)",
        catpush: "rgb(var(--cat-push) / <alpha-value>)",
        catlegs: "rgb(var(--cat-legs) / <alpha-value>)",
        catposture:"rgb(var(--cat-posture) / <alpha-value>)",
        catcore: "rgb(var(--cat-core) / <alpha-value>)",
        accentink:"rgb(var(--accent-ink) / <alpha-value>)",
        ok:      "rgb(var(--ok) / <alpha-value>)",
        warn:    "rgb(var(--warn) / <alpha-value>)",
        danger:  "rgb(var(--danger) / <alpha-value>)",
      },
      borderRadius: {
        xs: "6px", sm: "9px", DEFAULT: "12px",
        md: "14px", lg: "18px", xl: "22px", "2xl": "28px", "3xl": "34px",
      },
      boxShadow: {
        1: "var(--lift-1)", 2: "var(--lift-2)", 3: "var(--lift-3)", 4: "var(--lift-4)",
        innertop: "var(--inner-top)",
      },
      spacing: { 4.5: "1.125rem", 13: "3.25rem", 18: "4.5rem", 22: "5.5rem" },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Archivo", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      transitionTimingFunction: {
        out: "cubic-bezier(.19,1,.22,1)",
        spring: "cubic-bezier(.34,1.42,.58,1)",
        inout: "cubic-bezier(.65,0,.35,1)",
      },
    },
  },
  plugins: [],
};
