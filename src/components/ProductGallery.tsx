"use client";

import { useState } from "react";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";

interface ProductGalleryProps {
  name: string;
  material: string;
  images: string[];
  isAvailable: boolean;
  isNew: boolean;
}

/**
 * Galería de producto con cambio suave de miniatura si la joya tiene múltiples fotos.
 */
export function ProductGallery({
  name,
  material,
  images,
  isAvailable,
  isNew,
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeUrl = images[activeIndex] ?? images[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-4xl bg-yaya-surface p-6">
        {!isAvailable ? (
          <Badge variant="muted" className="absolute left-6 top-6 z-10">
            Agotado
          </Badge>
        ) : isNew ? (
          <Badge variant="accent" className="absolute left-6 top-6 z-10">
            Nuevo
          </Badge>
        ) : null}

        <Image
          src={activeUrl}
          alt={`${name} — ${material}`}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
      </div>

      {images.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {images.map((url, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Ver foto ${idx + 1} de ${name}`}
                className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition-all ${
                  isSelected
                    ? "border-yaya-wine opacity-100"
                    : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <Image
                  src={url}
                  alt={`${name} miniatura ${idx + 1}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
