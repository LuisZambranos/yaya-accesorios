import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Plus } from "lucide-react";
import { buildWhatsAppUrl, MockProduct } from "@/data/mockProducts";
import { formatCLP } from "@/lib/format";

interface ProductCardProps {
  product: MockProduct;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const whatsappUrl = buildWhatsAppUrl(product);

  return (
    <article className="group flex flex-col rounded-3xl bg-yaya-surface p-4 transition-transform duration-300 ease-editorial hover:-translate-y-1 md:p-5">
      {/* Cabecera de la tarjeta: Badge discreto arriba a la izquierda */}
      <div className="flex min-h-6 items-center justify-between">
        {!product.isAvailable ? (
          <span className="rounded-full bg-yaya-white/90 px-3 py-1 text-[11px] font-medium text-yaya-muted">
            Agotado
          </span>
        ) : product.isNew ? (
          <span className="rounded-full bg-yaya-accent px-3 py-1 text-[11px] font-medium text-yaya-white">
            Nuevo
          </span>
        ) : (
          <span />
        )}

        <span className="text-[11px] text-yaya-muted/80">
          {product.categoryName}
        </span>
      </div>

      {/* Fotografía centrada con espacio negativo generoso */}
      <Link
        href={`/producto/${product.slug}`}
        className="relative my-3 block aspect-square w-full overflow-hidden rounded-2xl"
      >
        <Image
          src={product.image}
          alt={`${product.name} — ${product.material}`}
          fill
          priority={priority}
          sizes="(max-width: 768px) 50vw, 25vw"
          className={`object-cover transition-transform duration-500 ease-editorial group-hover:scale-105 ${
            !product.isAvailable ? "opacity-60 grayscale-[20%]" : ""
          }`}
        />
      </Link>

      {/* Información y acciones */}
      <div className="mt-auto pt-2">
        <p className="text-[11px] font-medium tracking-wide text-yaya-muted">
          {product.material}
        </p>

        <Link href={`/producto/${product.slug}`} className="mt-1 block">
          <h3 className="line-clamp-1 font-serif text-xl font-medium text-yaya-wine transition-colors group-hover:text-yaya-accent">
            {product.name}
          </h3>
        </Link>

        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-base font-semibold tracking-tight text-yaya-wine">
            {formatCLP(product.priceClp)}
          </p>

          <div className="flex items-center gap-1.5">
            {product.isAvailable && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Pedir ${product.name} por WhatsApp`}
                title="Pedir por WhatsApp"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-yaya-white text-yaya-wine transition-colors duration-300 ease-editorial hover:bg-yaya-wine hover:text-yaya-white"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            )}
            <Link
              href={`/producto/${product.slug}`}
              aria-label={`Ver detalle de ${product.name}`}
              title="Ver detalle"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-yaya-white text-yaya-wine transition-colors duration-300 ease-editorial hover:bg-yaya-wine hover:text-yaya-white"
            >
              <Plus className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
