import type { Config } from "tailwindcss";

const withOpacity = (cssVar: string) => `rgb(var(${cssVar}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Todos los colores leen exclusivamente las variables de :root (globals.css)
        yaya: {
          bg: withOpacity("--yaya-bg"),
          surface: withOpacity("--yaya-surface"),
          white: withOpacity("--yaya-white"),
          wine: withOpacity("--yaya-wine"),
          "wine-hover": withOpacity("--yaya-wine-hover"),
          muted: withOpacity("--yaya-muted"),
          accent: withOpacity("--yaya-accent"),
          "accent-soft": withOpacity("--yaya-accent-soft"),
          gold: withOpacity("--yaya-gold"),
          success: withOpacity("--yaya-success"),
          whatsapp: withOpacity("--yaya-whatsapp"),
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      borderRadius: {
        "3xl": "var(--radius-card)",
        "4xl": "var(--radius-hero)",
      },
      transitionTimingFunction: {
        editorial: "var(--ease-editorial)",
      },
      transitionDuration: {
        fast: "var(--duration-fast)",
        base: "var(--duration-base)",
        slow: "var(--duration-slow)",
      },
    },
  },
  plugins: [],
};

export default config;
