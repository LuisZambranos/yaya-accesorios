"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

type CarouselTone = "light" | "dark";

interface CarouselArrowProps {
  direction: "prev" | "next";
  onClick: () => void;
  tone?: CarouselTone;
  className?: string;
}

const ARROW_TONE: Record<CarouselTone, string> = {
  light:
    "bg-yaya-white/85 text-yaya-wine shadow-md backdrop-blur hover:bg-yaya-white",
  dark: "bg-yaya-white/15 text-yaya-white backdrop-blur hover:bg-yaya-white/30",
};

/** Flecha circular reutilizable para carruseles de fotos. */
export function CarouselArrow({
  direction,
  onClick,
  tone = "light",
  className = "",
}: CarouselArrowProps) {
  const Icon = direction === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      aria-label={direction === "prev" ? "Foto anterior" : "Foto siguiente"}
      className={`yaya-transition absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full ${
        direction === "prev" ? "left-2" : "right-2"
      } ${ARROW_TONE[tone]} ${className}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

interface CarouselDotsProps {
  count: number;
  activeIndex: number;
  onSelect: (index: number) => void;
  tone?: CarouselTone;
  className?: string;
}

const DOT_ACTIVE: Record<CarouselTone, string> = {
  light: "w-4 bg-yaya-wine",
  dark: "w-4 bg-yaya-white",
};

const DOT_IDLE: Record<CarouselTone, string> = {
  light: "w-1.5 bg-yaya-wine/30 hover:bg-yaya-wine/60",
  dark: "w-1.5 bg-yaya-white/40 hover:bg-yaya-white/70",
};

/** Puntos indicadores: el activo se alarga como una píldora. */
export function CarouselDots({
  count,
  activeIndex,
  onSelect,
  tone = "light",
  className = "",
}: CarouselDotsProps) {
  if (count < 2) return null;
  return (
    <div
      className={`absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 ${className}`}
    >
      {Array.from({ length: count }).map((_, index) => (
        <button
          key={index}
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSelect(index);
          }}
          aria-label={`Ir a la foto ${index + 1}`}
          aria-current={index === activeIndex}
          className={`yaya-transition h-1.5 rounded-full ${
            index === activeIndex ? DOT_ACTIVE[tone] : DOT_IDLE[tone]
          }`}
        />
      ))}
    </div>
  );
}
