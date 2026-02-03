import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}", "./pages/**/*.{js,ts,jsx,tsx}", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        accent: {
          teal: "#00bcd4",
          gold: "#f4a261"
        }
      },
      boxShadow: {
        glow: "0 10px 45px rgba(0, 188, 212, 0.25)"
      }
    }
  },
  plugins: []
};

export default config;
