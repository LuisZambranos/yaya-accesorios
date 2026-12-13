"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CarouselArrow, CarouselDots } from "@/components/ui/CarouselControls";
import { useSwipe } from "@/lib/useSwipe";

interface ProductCardImageProps {
  href: string;
  images: string[];
  alt: string;
  priority?: boolean;
  dimmed?: boolean;
}

/**
 * Imagen de la tarjeta de producto. Si la joya tiene varias fotos muestra
 * flechas (visibles al pasar el cursor en escritorio) y puntos indicadores.
 */
export function ProductCardImage({
  href,
  images,
  alt,
  priority = false,
  dimmed = false,
}: ProductCardImageProps) {
  const [index, setIndex] = useState(0);
  const total = images.length;
  const hasMany = total > 1;

  const goPrev = () => setIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setIndex((prev) => (prev + 1) % total);
  const swipe = useSwipe(goPrev, goNext);

  return (
    <div
      {...(hasMany ? swipe : {})}
      className="relative my-3 aspect-square w-full overflow-hidden rounded-2xl bg-yaya-white"
    >
      <Link href={href} className="absolute inset-0 block" aria-label={alt}>
        <Image
          key={images[index]}
          src={images[index]}
          alt={alt}
          fill
          priority={priority && index === 0}
          sizes="(max-width: 768px) 50vw, 25vw"
          className={`yaya-image-zoom object-contain p-2 ${
            dimmed ? "opacity-75" : ""
          }`}
        />
      </Link>

      {hasMany && (
        <>
          <CarouselArrow
            direction="prev"
            onClick={goPrev}
            className="h-7 w-7 md:opacity-0 md:group-hover:opacity-100"
          />
          <CarouselArrow
            direction="next"
            onClick={goNext}
            className="h-7 w-7 md:opacity-0 md:group-hover:opacity-100"
          />
          <CarouselDots count={total} activeIndex={index} onSelect={setIndex} />
        </>
      )}
    </div>
  );
}
