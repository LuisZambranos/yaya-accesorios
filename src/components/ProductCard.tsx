import Link from "next/link";
import { ProductActions } from "@/components/ProductActions";
import { ProductCardImage } from "@/components/ProductCardImage";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { PriceTag } from "@/components/ui/PriceTag";
import { buildProductWhatsAppUrl, CatalogProduct } from "@/lib/catalog";

interface ProductCardProps {
  product: CatalogProduct;
  whatsappPhone: string;
  priority?: boolean;
}

export function ProductCard({
  product,
  whatsappPhone,
  priority = false,
}: ProductCardProps) {
  return (
    <article className="yaya-glass-card group flex flex-col rounded-3xl p-4 md:p-5">
      <div className="flex min-h-6 items-center justify-between gap-2">
        {!product.isAvailable || product.availabilityMode === "out_of_stock" ? (
          <Badge variant="muted">Agotado</Badge>
        ) : product.availabilityMode === "on_demand" ? (
          <Badge variant="gold">Bajo pedido</Badge>
        ) : product.isNew ? (
          <Badge variant="accent">Nuevo</Badge>
        ) : (
          <span className="text-[10px] font-semibold tracking-wider text-yaya-muted/80">
            {product.sku}
          </span>
        )}

        <span className="truncate text-[11px] text-yaya-muted/80">
          {!product.isAvailable ||
          product.availabilityMode === "out_of_stock" ||
          product.availabilityMode === "on_demand" ||
          product.isNew
            ? `${product.sku} · ${product.categoryName}`
            : product.categoryName}
        </span>
      </div>

      <ProductCardImage
        href={`/producto/${product.slug}`}
        images={product.images.length > 0 ? product.images : [product.image]}
        alt={`${product.name} (${product.sku}) — ${product.material}`}
        priority={priority}
        dimmed={!product.isAvailable || product.availabilityMode === "out_of_stock"}
      />

      <div className="mt-auto pt-2">
        <p className="truncate text-[11px] font-medium tracking-wide text-yaya-muted">
          {product.material}
          {product.measureOrFit ? ` · ${product.measureOrFit}` : ""}
        </p>

        <Link href={`/producto/${product.slug}`} className="mt-1 block">
          <h3 className="yaya-transition line-clamp-2 min-h-[2.75rem] font-serif text-lg font-medium leading-snug text-yaya-wine group-hover:text-yaya-accent md:text-xl">
            {product.name}
          </h3>
        </Link>

        {/* Línea 1: precio a la izquierda + WhatsApp directo a la derecha */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <PriceTag value={product.priceClp} size="md" />
          <a
            href={buildProductWhatsAppUrl(whatsappPhone, product, 1)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Pedir ${product.name} por WhatsApp`}
            title="Pedir directo por WhatsApp"
            className={buttonStyles({ variant: "ghost", size: "icon-sm" })}
          >
            <WhatsAppIcon className="h-5 w-5 text-yaya-whatsapp" />
          </a>
        </div>

        {/* Línea 2: botón horizontal "Agregar al carrito" -> stepper (- x +) */}
        <div className="mt-2.5">
          <ProductActions
            product={product}
            whatsappPhone={whatsappPhone}
            variant="compact"
          />
        </div>
      </div>
    </article>
  );
}
