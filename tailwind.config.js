/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#06080c",
        surface: "#0c1016",
        raised: "#121821",
        line: "#1d2530",
        text: "#e6edf3",
        muted: "#8b95a5",
        mint: "#5eead4",
        indigo: "#818cf8",
        amber: "#fbbf24",
        claude: "#d97757",
      },
      fontFamily: {
        sans: ['"Space Grotesk"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "Consolas", "monospace"],
      },
      screens: {
        xs: "450px",
      },
    },
  },
  plugins: [],
};
