/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101827",
        paper: "#f6f3eb",
        brass: "#b8860b",
        moss: "#406343",
        ember: "#bb4d00",
      },
      boxShadow: {
        panel: "0 20px 45px rgba(16, 24, 39, 0.08)",
      },
    },
  },
  plugins: [],
};
