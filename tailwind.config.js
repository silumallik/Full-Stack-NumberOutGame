/** @type {import('tailwindcss').Config} */
export default {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: { ink: "#171717", paper: "#f6f3ea", blue: "#4d7cff", lime: "#c6f36a", sun: "#ffe16a" },
      boxShadow: { hard: "5px 5px 0 #171717", "hard-sm": "3px 3px 0 #171717", "hard-blue": "5px 5px 0 #171717" },
      fontFamily: { sans: ["var(--font-space-grotesk)", "Arial", "sans-serif"] },
      keyframes: {
        pop: { "0%": { transform: "scale(.94)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
        reveal: { "0%": { transform: "rotate(-10deg) scale(.7)", opacity: "0" }, "100%": { transform: "rotate(0) scale(1)", opacity: "1" } }
      },
      animation: { pop: "pop .22s ease-out", reveal: "reveal .45s cubic-bezier(.2,.8,.2,1) both" }
    }
  },
  plugins: []
};
