import Image from "next/image";
import Link from "next/link";
import { ProductActions } from "@/components/ProductActions";
import { Badge } from "@/components/ui/Badge";
import { PriceTag } from "@/components/ui/PriceTag";
import { MockProduct } from "@/data/mockProducts";

interface ProductCardProps {
  product: MockProduct;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  return (
    <article className="yaya-glass-card group flex flex-col rounded-3xl p-4 md:p-5">
      {/* Cabecera de la tarjeta: Badge discreto arriba a la izquierda */}
      <div className="flex min-h-6 items-center justify-between">
        {!product.isAvailable ? (
          <Badge variant="muted">Agotado</Badge>
        ) : product.isNew ? (
          <Badge variant="accent">Nuevo</Badge>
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
          className={`yaya-image-zoom object-cover ${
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
          <h3 className="yaya-transition line-clamp-1 font-serif text-xl font-medium text-yaya-wine group-hover:text-yaya-accent">
            {product.name}
          </h3>
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <PriceTag value={product.priceClp} size="md" />
          <ProductActions product={product} variant="compact" />
        </div>
      </div>
    </article>
  );
}
