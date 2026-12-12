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
import { fetchProductDetail } from "@/lib/catalog";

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
    title: product.name,
    description:
      product.description ??
      `${product.name} en ${product.material} — ${product.categoryName}.`,
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const { settings, product, related } = await fetchProductDetail(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-yaya-bg text-yaya-wine">
      <Navbar
        whatsappPhone={settings.whatsappPhone}
        storeName={settings.storeName}
      />

      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
        <Link
          href="/#catalogo"
          className="yaya-transition inline-flex items-center gap-2 text-xs font-medium text-yaya-muted hover:text-yaya-wine"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver al catálogo</span>
        </Link>

        {/* Layout detalle de joya */}
        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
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
            <Badge variant="surface" className="w-fit py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-yaya-gold" />
              <span>{product.material}</span>
              <span className="text-yaya-muted/50">·</span>
              <span className="text-yaya-muted">{product.categoryName}</span>
            </Badge>

            <h1 className="mt-4 font-serif text-4xl font-medium leading-tight text-yaya-wine md:text-5xl">
              {product.name}
            </h1>

            <PriceTag value={product.priceClp} size="lg" className="mt-4 w-fit" />

            {product.description && (
              <p className="mt-5 text-sm leading-relaxed text-yaya-muted md:text-base">
                {product.description}
              </p>
            )}

            <ul className="mt-6 space-y-2.5 border-y border-yaya-wine/10 py-6">
              <li className="flex items-center gap-3 text-sm text-yaya-wine">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-surface text-yaya-accent">
                  <Check className="h-3 w-3" />
                </span>
                <span>Material: {product.material}</span>
              </li>
              <li className="flex items-center gap-3 text-sm text-yaya-wine">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-surface text-yaya-accent">
                  <Check className="h-3 w-3" />
                </span>
                <span>
                  {product.isAvailable
                    ? `Disponible (${product.stock} en stock)`
                    : "Temporalmente agotado"}
                </span>
              </li>
            </ul>

            <div className="mt-7">
              <ProductActions
                product={product}
                whatsappPhone={settings.whatsappPhone}
                variant="full"
              />
            </div>

            <p className="mt-3 text-xs text-yaya-muted">
              Al hacer clic se abrirá WhatsApp con el nombre, cantidad y precio de
              esta joya ya escritos para atenderte al instante.
            </p>
          </Reveal>
        </div>

        {related.length > 0 && (
          <Reveal className="mt-20">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-yaya-gold">
                  También te puede gustar
                </p>
                <h2 className="mt-1 font-serif text-3xl font-medium text-yaya-wine">
                  Más piezas de Yaya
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
