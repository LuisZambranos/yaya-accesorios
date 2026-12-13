import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { PriceTag } from "@/components/ui/PriceTag";
import { Reveal } from "@/components/ui/Reveal";
import {
  buildGeneralWhatsAppUrl,
  buildProductWhatsAppUrl,
  CatalogProduct,
} from "@/lib/catalog";
import { formatCLP } from "@/lib/format";

interface HeroSectionProps {
  products: CatalogProduct[];
  whatsappPhone: string;
}

const TILE_CLASSES = [
  "col-span-2 row-span-2 rounded-4xl",
  "rounded-3xl",
  "rounded-3xl",
  "rounded-3xl",
  "rounded-4xl",
  "rounded-3xl",
];

export function HeroSection({ products, whatsappPhone }: HeroSectionProps) {
  const featured = products.find((p) => p.isFeatured) ?? products[0] ?? null;
  const ordered = featured
    ? [featured, ...products.filter((p) => p.id !== featured.id)]
    : [];
  const tiles = ordered.slice(0, TILE_CLASSES.length);
  const miniCards = ordered.filter((p) => p.isAvailable).slice(1, 4);

  const heroWhatsappUrl = featured
    ? buildProductWhatsAppUrl(whatsappPhone, featured)
    : buildGeneralWhatsAppUrl(whatsappPhone);

  return (
    <section
      aria-label="Presentación"
      className="relative isolate mx-auto flex w-full max-w-7xl items-center px-5 md:h-[calc(100svh-var(--navbar-height-desktop))] md:max-h-[var(--hero-max-height)] md:min-h-[var(--hero-min-height)] md:px-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="yaya-hero-glow absolute -right-24 top-1/2 h-[120%] w-[62%] -translate-y-1/2 rounded-full" />
        <svg
          className="absolute -left-10 bottom-0 hidden h-3/4 w-[70%] text-yaya-gold md:block"
          viewBox="0 0 600 400"
          fill="none"
        >
          <path
            d="M-20 330 C 120 380, 220 240, 330 270 S 520 360, 640 200"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="grid w-full gap-8 py-6 md:h-full md:max-h-[740px] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:grid-rows-[minmax(0,1fr)_auto] md:gap-x-10 md:gap-y-6 md:py-8 lg:gap-x-16">
        <Reveal immediate className="flex flex-col justify-center md:min-h-0">
          <Badge variant="surface" className="w-fit py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-yaya-gold" />
            <span>Baño de Oro &amp; Plata 925</span>
          </Badge>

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
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              <span>Explorar catálogo</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href={heroWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: "secondary", size: "lg" })}
            >
              <WhatsAppIcon className="h-4 w-4 text-yaya-whatsapp" />
              <span>Pedir por WhatsApp</span>
            </a>
          </div>
        </Reveal>

        <Reveal
          immediate
          delay={120}
          className="aspect-[5/6] md:row-span-2 md:aspect-auto md:min-h-0"
        >
          {tiles.length > 0 ? (
            <div className="grid h-full grid-cols-3 grid-rows-3 gap-2.5 md:gap-3">
              {tiles.map((product, index) => (
                <Link
                  key={product.id}
                  href={`/producto/${product.slug}`}
                  aria-label={`${product.name} — ${formatCLP(product.priceClp)}`}
                  className={`group relative block overflow-hidden border border-yaya-wine/5 bg-yaya-white ${TILE_CLASSES[index]}`}
                >
                  <Image
                    src={product.image}
                    alt={`${product.name} — ${product.material}`}
                    fill
                    priority={index < 2}
                    sizes={
                      index === 0
                        ? "(max-width: 768px) 70vw, 32vw"
                        : "(max-width: 768px) 30vw, 16vw"
                    }
                    className="yaya-image-zoom object-contain p-3"
                  />

                  {index === 0 ? (
                    <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-full bg-yaya-white/90 py-2 pl-4 pr-2 backdrop-blur-md">
                      <div className="min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-yaya-accent">
                          {product.isNew ? "Recién llegado" : "Destacado"}
                        </p>
                        <p className="truncate text-sm font-medium text-yaya-wine">
                          {product.name}
                        </p>
                      </div>
                      <span className="yaya-transition flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-yaya-wine text-yaya-white group-hover:bg-yaya-wine-hover">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                  ) : (
                    <PriceTag
                      value={product.priceClp}
                      size="sm"
                      variant="soft"
                      className="yaya-transition absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 max-md:opacity-100"
                    />
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center rounded-4xl bg-yaya-surface p-8 text-center">
              <Sparkles className="h-8 w-8 text-yaya-gold" />
              <p className="mt-3 font-serif text-2xl text-yaya-wine">
                Catálogo en preparación
              </p>
              <p className="mt-1 max-w-xs text-xs text-yaya-muted">
                Pronto verás nuestras joyas destacadas aquí.
              </p>
            </div>
          )}
        </Reveal>

        {miniCards.length > 0 && (
          <Reveal
            immediate
            delay={220}
            className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 [@media(max-height:620px)]:md:hidden"
          >
            {miniCards.map((product) => (
              <Link
                key={product.id}
                href={`/producto/${product.slug}`}
                className="yaya-glass-card group flex min-w-[220px] snap-start items-center gap-3 rounded-3xl p-2.5 pr-3 md:min-w-0"
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-yaya-white lg:h-16 lg:w-16">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="64px"
                    className="yaya-image-zoom object-contain p-1"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-yaya-wine">
                    {product.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-yaya-muted">
                    {product.material}
                  </p>
                  <PriceTag value={product.priceClp} size="sm" className="mt-1.5" />
                </div>
              </Link>
            ))}
          </Reveal>
        )}
      </div>
    </section>
  );
}
