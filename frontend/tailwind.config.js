/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#071638",
          900: "#0A1F4D",
          800: "#0F2D6B",
          700: "#173D8A",
          600: "#1E4CA8",
        },
        gold: {
          400: "#FFCA28",
          500: "#F5B800",
          600: "#DDA500",
        },
      },
      fontFamily: {
        sans: ["Poppins", "Inter", "system-ui", "sans-serif"],
        script: ["'Dancing Script'", "'Playfair Display'", "cursive"],
        serifItalic: ["'Playfair Display'", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 10px 30px -8px rgba(10, 31, 77, 0.12), 0 4px 12px -4px rgba(10, 31, 77, 0.06)",
        hero: "0 20px 50px -12px rgba(10, 31, 77, 0.28)",
      },
    },
  },
  plugins: [],
};
