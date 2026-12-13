"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X } from "lucide-react";
import { CarouselArrow, CarouselDots } from "@/components/ui/CarouselControls";
import { useSwipe } from "@/lib/useSwipe";

interface ImageLightboxProps {
  open: boolean;
  images: string[];
  index: number;
  alt: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Visor de fotos a pantalla completa con flechas, puntos, miniaturas, teclado y swipe.
 * Se monta en <body> mediante un portal para ocupar siempre toda la pantalla,
 * aunque el componente que lo abre esté dentro de un contenedor con transform.
 */
export function ImageLightbox({
  open,
  images,
  index,
  alt,
  onIndexChange,
  onClose,
}: ImageLightboxProps) {
  const [mounted, setMounted] = useState(false);
  const total = images.length;
  const goPrev = () => onIndexChange((index - 1 + total) % total);
  const goNext = () => onIndexChange((index + 1) % total);
  const swipe = useSwipe(goPrev, goNext);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowLeft") {
        onIndexChange((index - 1 + total) % total);
      } else if (event.key === "ArrowRight") {
        onIndexChange((index + 1) % total);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, index, total, onClose, onIndexChange]);

  if (!mounted || !open || total === 0) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Fotos de ${alt}`}
      onClick={onClose}
      className="yaya-filter-enter yaya-lightbox-backdrop fixed inset-0 z-[80] flex flex-col text-yaya-wine"
    >
      <div className="flex items-center justify-between px-4 py-3 md:px-8 md:py-4">
        <span className="text-xs font-medium tracking-wider text-yaya-muted">
          {index + 1} / {total}
        </span>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          aria-label="Cerrar visor de fotos"
          className="yaya-transition flex h-11 w-11 items-center justify-center rounded-full bg-yaya-white text-yaya-wine shadow-md hover:bg-yaya-surface"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative min-h-0 w-full flex-1 px-3 md:px-20" {...swipe}>
        <div
          onClick={(event) => event.stopPropagation()}
          className="relative mx-auto h-full w-full max-w-6xl overflow-hidden rounded-3xl bg-yaya-white shadow-2xl"
        >
          <Image
            key={images[index]}
            src={images[index]}
            alt={`${alt} — foto ${index + 1}`}
            fill
            sizes="100vw"
            quality={90}
            className="yaya-filter-enter object-contain p-2 md:p-4"
          />
          <CarouselDots
            count={total}
            activeIndex={index}
            onSelect={onIndexChange}
            className="bottom-3"
          />
        </div>

        {total > 1 && (
          <>
            <CarouselArrow
              direction="prev"
              onClick={goPrev}
              className="left-5 h-11 w-11 md:left-6"
            />
            <CarouselArrow
              direction="next"
              onClick={goNext}
              className="right-5 h-11 w-11 md:right-6"
            />
          </>
        )}
      </div>

      {total > 1 ? (
        <div
          onClick={(event) => event.stopPropagation()}
          className="mx-auto flex max-w-full gap-2 overflow-x-auto px-4 py-3"
        >
          {images.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => onIndexChange(idx)}
              aria-label={`Ver foto ${idx + 1}`}
              className={`yaya-transition relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-yaya-white ${
                idx === index
                  ? "border-yaya-wine"
                  : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <Image
                src={url}
                alt=""
                fill
                sizes="56px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      ) : (
        <div className="h-4" />
      )}
    </div>,
    document.body,
  );
}
