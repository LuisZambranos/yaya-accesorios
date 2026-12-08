"use client";

import { Minus, Plus } from "lucide-react";

type StepperSize = "sm" | "md";

interface QuantityStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  size?: StepperSize;
  /** Nombre del producto, para etiquetas accesibles. */
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<
  StepperSize,
  { wrapper: string; button: string; icon: string; count: string }
> = {
  sm: {
    wrapper: "p-0.5",
    button: "h-7 w-7",
    icon: "h-3 w-3",
    count: "min-w-5 text-xs",
  },
  md: {
    wrapper: "p-1",
    button: "h-8 w-8",
    icon: "h-3.5 w-3.5",
    count: "min-w-6 text-sm",
  },
};

const STEP_BUTTON_BASE =
  "yaya-transition flex shrink-0 items-center justify-center rounded-full text-yaya-wine hover:bg-yaya-wine hover:text-yaya-white disabled:pointer-events-none disabled:opacity-35";

/**
 * Selector de cantidad reutilizable (− 1 +). Controlado: el padre guarda el valor.
 * Respeta min/max (ej. stock disponible) y deshabilita el botón al llegar al límite.
 */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = "md",
  label = "producto",
  className = "",
}: QuantityStepperProps) {
  const styles = SIZE_CLASSES[size];

  return (
    <div
      role="group"
      aria-label={`Cantidad de ${label}`}
      className={`inline-flex items-center gap-0.5 rounded-full bg-yaya-white/85 ${styles.wrapper} ${className}`}
    >
      <button
        type="button"
        aria-label={`Quitar una unidad de ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={`${STEP_BUTTON_BASE} ${styles.button}`}
      >
        <Minus className={styles.icon} />
      </button>

      <span
        aria-live="polite"
        className={`text-center font-semibold tabular-nums text-yaya-wine ${styles.count}`}
      >
        {value}
      </span>

      <button
        type="button"
        aria-label={`Agregar una unidad de ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={`${STEP_BUTTON_BASE} ${styles.button}`}
      >
        <Plus className={styles.icon} />
      </button>
    </div>
  );
}
