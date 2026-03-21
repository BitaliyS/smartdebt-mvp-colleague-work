/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#185FA5",
        "primary-hover": "#0C447C",
        danger: "#E24B4A",
        "danger-dark": "#A32D2D",
        success: "#3B6D11",
        "success-light": "#639922",
        warning: "#EF9F27",
        "warning-dark": "#854F0B",
        "bg-app": "#F5F5F3",
        "sidebar-border": "rgba(0,0,0,0.1)",
        "card-bg": "#f5f5f3",
        "primary-tint": "#E6F1FB",
      },
    },
  },
  plugins: [],
}
