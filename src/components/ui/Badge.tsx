import { ReactNode } from "react";

type BadgeVariant = "accent" | "muted" | "surface" | "white" | "gold";

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  accent: "bg-yaya-accent text-yaya-white",
  muted: "bg-yaya-white/90 text-yaya-muted",
  surface: "bg-yaya-surface text-yaya-wine",
  white: "bg-yaya-white/90 text-yaya-wine backdrop-blur-sm",
  gold: "border border-yaya-gold/40 bg-yaya-gold/15 text-yaya-wine",
};

/**
 * Insignia reutilizable conectada a los tokens de color de :root.
 */
export function Badge({
  children,
  variant = "surface",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-medium tracking-wide ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
