import { formatCLP } from "@/lib/format";

type PriceTagSize = "sm" | "md" | "lg";
type PriceTagVariant = "solid" | "soft";

interface PriceTagProps {
  value: number;
  size?: PriceTagSize;
  variant?: PriceTagVariant;
  className?: string;
}

const SIZE_CLASSES: Record<PriceTagSize, string> = {
  sm: "px-2.5 py-1 text-[11px]",
  md: "px-3.5 py-1.5 text-sm",
  lg: "px-5 py-2 text-2xl md:text-3xl",
};

const VARIANT_CLASSES: Record<PriceTagVariant, string> = {
  // Máxima jerarquía: vino con texto claro
  solid: "bg-yaya-wine text-yaya-white",
  // Para superficies ya oscuras o sobre imagen
  soft: "bg-yaya-white/90 text-yaya-wine backdrop-blur-sm",
};

/** Etiqueta de precio reutilizable (CLP) con fondo propio para dar jerarquía visual. */
export function PriceTag({
  value,
  size = "md",
  variant = "solid",
  className = "",
}: PriceTagProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold tracking-tight ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {formatCLP(value)}
    </span>
  );
}
