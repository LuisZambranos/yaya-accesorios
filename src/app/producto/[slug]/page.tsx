import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ProductActions } from "@/components/ProductActions";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { Badge } from "@/components/ui/Badge";
import { PriceTag } from "@/components/ui/PriceTag";
import { Reveal } from "@/components/ui/Reveal";
import { fetchProductDetail, fetchStoreData } from "@/lib/catalog";

export const revalidate = 60;
export const dynamicParams = true;

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await fetchProductDetail(slug);
  if (!product) {
    return { title: "Producto no encontrado" };
  }
  return {
    title: `${product.name} (${product.sku})`,
    description:
      product.description ??
      `${product.name} [${product.sku}] en ${product.material} — ${product.categoryName}.`,
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const [{ settings, product, related }, { products: allProducts }] =
    await Promise.all([fetchProductDetail(slug), fetchStoreData()]);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-yaya-bg text-yaya-wine">
      <Navbar
        whatsappPhone={settings.whatsappPhone}
        storeName={settings.storeName}
        products={allProducts}
      />

      <main className="mx-auto max-w-6xl px-5 py-4 md:px-8 md:py-6">
        <Link
          href="/#catalogo"
          className="yaya-transition inline-flex items-center gap-2 text-xs font-medium text-yaya-muted hover:text-yaya-wine"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al catálogo</span>
        </Link>

        {/* Layout detalle de joya */}
        <div className="mt-4 grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,26rem)_1fr] md:gap-10">
          <Reveal immediate>
            <ProductGallery
              name={product.name}
              material={product.material}
              images={product.images}
              isAvailable={product.isAvailable}
              isNew={product.isNew}
            />
          </Reveal>

          <Reveal immediate delay={120} className="flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="surface" className="w-fit py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-yaya-gold" />
                <span>{product.material}</span>
                <span className="text-yaya-muted/50">·</span>
                <span className="text-yaya-muted">{product.categoryName}</span>
              </Badge>
              <Badge variant="white" className="py-1.5 font-semibold">
                Código: {product.sku}
              </Badge>
            </div>

            <h1 className="mt-3 font-serif text-2xl font-medium leading-tight text-yaya-wine md:text-4xl">
              {product.name}
            </h1>

            <PriceTag value={product.priceClp} size="lg" className="mt-3 w-fit" />

            {product.description && (
              <p className="mt-3 text-sm leading-relaxed text-yaya-muted">
                {product.description}
              </p>
            )}

            <ul className="mt-4 space-y-1.5 border-y border-yaya-wine/10 py-4">
              <li className="flex items-center gap-3 text-sm text-yaya-wine">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-surface text-yaya-accent">
                  <Check className="h-3 w-3" />
                </span>
                <span>Especificación: {product.material}</span>
              </li>
              {product.measureOrFit && (
                <li className="flex items-center gap-3 text-sm text-yaya-wine">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-surface text-yaya-accent">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>Medida / Ajuste: {product.measureOrFit}</span>
                </li>
              )}
              <li className="flex items-center gap-3 text-sm text-yaya-wine">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-surface text-yaya-accent">
                  <Check className="h-3 w-3" />
                </span>
                <span>
                  {product.availabilityMode === "out_of_stock" ||
                  !product.isAvailable
                    ? "Agotado · Consultar reposición"
                    : product.availabilityMode === "on_demand"
                      ? product.leadTimeNote ||
                        "Bajo pedido · sujeto a confirmación con proveedor"
                      : `Disponible (${product.stock} en stock)`}
                </span>
              </li>
            </ul>

            <div className="mt-5">
              <ProductActions
                product={product}
                whatsappPhone={settings.whatsappPhone}
                variant="full"
              />
            </div>

            <p className="mt-3 text-xs text-yaya-muted">
              Al hacer clic se abrirá WhatsApp con el código {product.sku}, nombre,
              cantidad y precio ya escritos para atenderte al instante.
            </p>
          </Reveal>
        </div>

        {related.length > 0 && (
          <Reveal className="mt-12">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-yaya-gold">
                  También te puede gustar
                </p>
                <h2 className="mt-1 font-serif text-3xl font-medium text-yaya-wine">
                  Más piezas de {product.categoryName}
                </h2>
              </div>
              <Link
                href="/#catalogo"
                className="yaya-transition text-xs font-medium text-yaya-muted underline-offset-4 hover:text-yaya-wine hover:underline"
              >
                Ver todo
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {related.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  whatsappPhone={settings.whatsappPhone}
                />
              ))}
            </div>
          </Reveal>
        )}
      </main>

      <Footer
        storeName={settings.storeName}
        contactEmail={settings.contactEmail}
      />
    </div>
  );
}
