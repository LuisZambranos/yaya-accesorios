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
        // Regla 80 / 15 / 5 — Sistema de Diseño Accesorios Yaya (Inspiración Lumiel)
        yaya: {
          bg: "#FDF9FA",        // Lienzo principal (80%)
          surface: "#F7EFF1",   // Tarjetas de producto (rosa polvo ultra suave)
          white: "#FFFFFF",     // Superficies elevadas / inputs
          wine: "#521528",      // Contraste editorial, CTAs y texto fuerte (15%)
          "wine-hover": "#3E0F1E",
          muted: "#7A5C65",     // Texto secundario y metadatos
          accent: "#E04F82",    // Fucsia/Rosa elegante (5%)
          "accent-soft": "#F4B6CB",
          gold: "#C5A059",      // Dorado cepillado (detalles de joyería)
        },
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "3xl": "1.75rem",
        "4xl": "2.25rem",
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
