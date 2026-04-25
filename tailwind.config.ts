import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        coffee: {
          50:  "#FDF6EC",
          100: "#F5E6C8",
          200: "#E8C87E",
          300: "#D4A043",
          400: "#C8A165",
          500: "#B8873A",
          600: "#956530",
          700: "#6B4226",
          800: "#4A2A12",
          900: "#3D1A00",
        },
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
