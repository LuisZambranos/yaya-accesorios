"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { CarouselArrow, CarouselDots } from "@/components/ui/CarouselControls";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { useSwipe } from "@/lib/useSwipe";

interface ProductGalleryProps {
  name: string;
  material: string;
  images: string[];
  isAvailable: boolean;
  isNew: boolean;
}

/**
 * Galería de producto: flechas y puntos si hay varias fotos, miniaturas,
 * swipe en móvil y visor ampliado a pantalla completa al hacer clic.
 */
export function ProductGallery({
  name,
  material,
  images,
  isAvailable,
  isNew,
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const total = images.length;
  const hasMany = total > 1;
  const activeUrl = images[activeIndex] ?? images[0];

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);
  const swipe = useSwipe(goPrev, goNext);

  return (
    <div className="space-y-2">
      <div
        {...(hasMany ? swipe : {})}
        onClick={() => setLightboxOpen(true)}
        className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-3xl border border-yaya-wine/10 bg-yaya-white"
      >
        {!isAvailable ? (
          <Badge variant="surface" className="absolute left-4 top-4 z-10">
            Consultar disponibilidad
          </Badge>
        ) : isNew ? (
          <Badge variant="accent" className="absolute left-4 top-4 z-10">
            Nuevo
          </Badge>
        ) : null}

        <Image
          key={activeUrl}
          src={activeUrl}
          alt={`${name} — ${material}`}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="yaya-filter-enter object-contain p-3"
        />

        <span className="yaya-transition pointer-events-none absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-yaya-white/85 text-yaya-wine shadow-md backdrop-blur md:opacity-0 md:group-hover:opacity-100">
          <Maximize2 className="h-4 w-4" />
        </span>

        {hasMany && (
          <>
            <CarouselArrow direction="prev" onClick={goPrev} className="h-8 w-8" />
            <CarouselArrow direction="next" onClick={goNext} className="h-8 w-8" />
            <CarouselDots
              count={total}
              activeIndex={activeIndex}
              onSelect={setActiveIndex}
              className="bottom-3"
            />
          </>
        )}
      </div>

      {hasMany && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((url, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Ver foto ${idx + 1} de ${name}`}
                className={`yaya-transition relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 bg-yaya-white ${
                  isSelected
                    ? "border-yaya-wine opacity-100"
                    : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <Image
                  src={url}
                  alt={`${name} miniatura ${idx + 1}`}
                  fill
                  sizes="48px"
                  className="object-contain p-1"
                />
              </button>
            );
          })}
        </div>
      )}

      <ImageLightbox
        open={lightboxOpen}
        images={images}
        index={activeIndex}
        alt={name}
        onIndexChange={setActiveIndex}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
