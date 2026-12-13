import { useRef } from "react";

const SWIPE_THRESHOLD_PX = 40;

/** Detecta deslizamientos horizontales en pantallas táctiles (carrusel de fotos). */
export function useSwipe(onPrev: () => void, onNext: () => void) {
  const startX = useRef<number | null>(null);

  return {
    onTouchStart: (event: React.TouchEvent) => {
      startX.current = event.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (event: React.TouchEvent) => {
      if (startX.current === null) return;
      const endX = event.changedTouches[0]?.clientX ?? startX.current;
      const delta = endX - startX.current;
      startX.current = null;
      if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
      if (delta > 0) onPrev();
      else onNext();
    },
  };
}
