type ButtonVariant = "primary" | "secondary" | "surface" | "icon" | "light" | "ghost";
type ButtonSize = "sm" | "md" | "lg" | "icon" | "icon-sm";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-yaya-wine text-yaya-white hover:bg-yaya-wine-hover",
  secondary: "bg-yaya-white/85 text-yaya-wine hover:bg-yaya-white",
  surface: "bg-yaya-surface text-yaya-muted hover:text-yaya-wine",
  icon: "bg-yaya-white text-yaya-wine hover:bg-yaya-wine hover:text-yaya-white",
  // Para fondos oscuros (ej. Navbar vino): botón claro con hover de acento
  light: "bg-yaya-white text-yaya-wine hover:bg-yaya-accent-soft",
  // Sin fondo: ideal para iconos de marca con color propio (ej. WhatsApp)
  ghost: "bg-transparent hover:scale-110 hover:opacity-85",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-xs",
  md: "px-6 py-3 text-xs md:text-sm",
  lg: "px-7 py-3.5 text-sm",
  icon: "h-9 w-9 p-0",
  "icon-sm": "h-8 w-8 p-0",
};

/**
 * Helper reutilizable para mantener botones, links y acciones circulares
 * 100% consistentes con los tokens y transiciones de :root.
 */
export function buttonStyles({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return `inline-flex items-center justify-center gap-2 rounded-full font-medium yaya-transition ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`;
}
