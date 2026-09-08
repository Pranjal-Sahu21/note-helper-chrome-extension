/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{html,js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#09090b", // Dark charcoal black background
        foreground: "#fafafa",
        card: {
          DEFAULT: "#18181b", // Dark gray card container
          foreground: "#fafafa",
        },
        popover: {
          DEFAULT: "#18181b",
          foreground: "#fafafa",
        },
        primary: {
          DEFAULT: "#2563eb", // Royal blue accent
          foreground: "#ffffff",
        },
        secondary: {
          DEFAULT: "#27272a",
          foreground: "#fafafa",
        },
        muted: {
          DEFAULT: "#27272a",
          foreground: "#a1a1aa",
        },
        accent: {
          DEFAULT: "#3b82f6", // Royal blue accent
          foreground: "#ffffff",
        },
        border: "#27272a", // Dark border
      },
    },
  },
  plugins: [],
};
