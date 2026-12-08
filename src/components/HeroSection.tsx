import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, MessageCircle, Sparkles } from "lucide-react";
import { buildWhatsAppUrl, MockProduct } from "@/data/mockProducts";
import { formatCLP } from "@/lib/format";

interface HeroSectionProps {
  /** Productos del catálogo; el destacado ocupa la tesela principal del mosaico. */
  products: MockProduct[];
}

/**
 * Clases de cada tesela del mosaico (grilla 3x3). La primera ocupa 2x2 (producto destacado).
 * Estilo inspirado en las referencias Glisty/Pearl: piezas redondeadas separadas por un gap fino.
 */
const TILE_CLASSES = [
  "col-span-2 row-span-2 rounded-[2rem]",
  "rounded-3xl",
  "rounded-3xl",
  "rounded-3xl",
  "rounded-[2rem]",
  "rounded-3xl",
];

export function HeroSection({ products }: HeroSectionProps) {
  const featured = products.find((p) => p.isFeatured) ?? products[0];
  const ordered = [featured, ...products.filter((p) => p.id !== featured.id)];
  const tiles = ordered.slice(0, TILE_CLASSES.length);
  const miniCards = ordered.filter((p) => p.isAvailable).slice(1, 4);

  return (
    <section
      aria-label="Presentación"
      className="relative mx-auto flex w-full max-w-7xl items-center px-5 md:h-[calc(100svh-5rem)] md:max-h-[860px] md:min-h-[540px] md:px-8"
    >
      {/* Decoración de fondo: resplandor rosa + trazo dorado (guiño al swirl de Glisty) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-24 top-1/2 h-[120%] w-[62%] -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(244,182,203,0.45),rgba(253,249,250,0))]" />
        <svg
          className="absolute -left-10 bottom-0 hidden h-3/4 w-[70%] md:block"
          viewBox="0 0 600 400"
          fill="none"
        >
          <path
            d="M-20 330 C 120 380, 220 240, 330 270 S 520 360, 640 200"
            stroke="#C5A059"
            strokeOpacity="0.35"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="grid w-full gap-8 py-6 md:h-full md:max-h-[740px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:grid-rows-[minmax(0,1fr)_auto] md:gap-x-10 md:gap-y-6 md:py-8 lg:gap-x-16">
        {/* ── Copy + CTA ─────────────────────────────────────────── */}
        <div className="flex flex-col justify-center md:min-h-0">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-yaya-surface px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-yaya-wine">
            <Sparkles className="h-3.5 w-3.5 text-yaya-gold" />
            <span>Baño de Oro &amp; Plata 925</span>
          </div>

          <h1 className="mt-5 font-serif text-[clamp(2.5rem,min(5.4vw,9vh),5rem)] font-medium leading-[1.02] tracking-tight text-yaya-wine">
            Joyas que
            <br />
            realzan <span className="italic text-yaya-accent">tu estilo</span>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-yaya-muted [@media(max-height:700px)]:hidden md:text-base">
            Diseños únicos, livianos y de alta calidad. Elige tu pieza favorita y
            pídela directo por WhatsApp.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#catalogo"
              className="inline-flex items-center gap-2 rounded-full bg-yaya-wine px-7 py-3.5 text-sm font-medium text-yaya-white transition-colors duration-300 ease-editorial hover:bg-yaya-wine-hover"
            >
              <span>Explorar catálogo</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href={buildWhatsAppUrl(featured)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-yaya-white/80 px-5 py-3.5 text-sm font-medium text-yaya-wine transition-colors duration-300 ease-editorial hover:bg-yaya-white"
            >
              <MessageCircle className="h-4 w-4 text-yaya-accent" />
              <span>Pedir por WhatsApp</span>
            </a>
          </div>
        </div>

        {/* ── Mosaico de productos (ocupa ambas filas en desktop) ──── */}
        <div className="aspect-[5/6] md:row-span-2 md:aspect-auto md:min-h-0">
          <div className="grid h-full grid-cols-3 grid-rows-3 gap-2.5 md:gap-3">
            {tiles.map((product, index) => (
              <Link
                key={product.id}
                href={`/producto/${product.slug}`}
                aria-label={`${product.name} — ${formatCLP(product.priceClp)}`}
                className={`group relative block overflow-hidden bg-yaya-surface ${TILE_CLASSES[index]}`}
              >
                <Image
                  src={product.image}
                  alt={`${product.name} — ${product.material}`}
                  fill
                  priority={index < 2}
                  sizes={index === 0 ? "(max-width: 768px) 70vw, 32vw" : "(max-width: 768px) 30vw, 16vw"}
                  className="object-cover transition-transform duration-700 ease-editorial group-hover:scale-105"
                />

                {index === 0 ? (
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-full bg-yaya-white/90 py-2 pl-4 pr-2 backdrop-blur-md">
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-yaya-accent">
                        {product.isNew ? "Recién llegado" : "Destacado"}
                      </p>
                      <p className="truncate text-sm font-medium text-yaya-wine">{product.name}</p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-yaya-wine text-yaya-white">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                ) : (
                  <span className="absolute bottom-2 left-2 rounded-full bg-yaya-white/90 px-2.5 py-1 text-[11px] font-semibold text-yaya-wine opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100 max-md:opacity-100">
                    {formatCLP(product.priceClp)}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>

        {/* ── Mini tarjetas de producto (estilo Pearl) ─────────────── */}
        <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 [@media(max-height:620px)]:md:hidden">
          {miniCards.map((product) => (
            <Link
              key={product.id}
              href={`/producto/${product.slug}`}
              className="group flex min-w-[220px] snap-start items-center gap-3 rounded-3xl bg-yaya-white/80 p-2.5 pr-3 backdrop-blur-sm transition-transform duration-300 ease-editorial hover:-translate-y-0.5 md:min-w-0"
            >
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-yaya-surface lg:h-16 lg:w-16">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-yaya-wine">{product.name}</p>
                <p className="mt-0.5 text-[11px] text-yaya-muted">{product.material}</p>
                <p className="mt-1 text-sm font-semibold text-yaya-wine">
                  {formatCLP(product.priceClp)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
