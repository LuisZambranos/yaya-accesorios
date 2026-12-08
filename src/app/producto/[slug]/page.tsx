import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, MessageCircle, Sparkles } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ProductCard } from "@/components/ProductCard";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { buildWhatsAppUrl, MOCK_PRODUCTS } from "@/data/mockProducts";
import { formatCLP } from "@/lib/format";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return MOCK_PRODUCTS.map((product) => ({ slug: product.slug }));
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const product = MOCK_PRODUCTS.find((item) => item.slug === slug);

  if (!product) {
    notFound();
  }

  const whatsappUrl = buildWhatsAppUrl(product);
  const relatedProducts = MOCK_PRODUCTS.filter(
    (item) => item.id !== product.id
  ).slice(0, 4);

  return (
    <div className="min-h-screen bg-yaya-bg text-yaya-wine">
      <Navbar />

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
          {/* Imagen principal en tarjeta rosa polvo */}
          <Reveal
            immediate
            className="relative aspect-square overflow-hidden rounded-4xl bg-yaya-surface p-6"
          >
            {!product.isAvailable ? (
              <Badge variant="muted" className="absolute left-6 top-6 z-10">
                Agotado
              </Badge>
            ) : product.isNew ? (
              <Badge variant="accent" className="absolute left-6 top-6 z-10">
                Nuevo
              </Badge>
            ) : null}

            <Image
              src={product.image}
              alt={`${product.name} — ${product.material}`}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </Reveal>

          {/* Información y CTA WhatsApp */}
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

            <p className="mt-4 text-3xl font-semibold tracking-tight text-yaya-wine">
              {formatCLP(product.priceClp)}
            </p>

            <p className="mt-5 text-sm leading-relaxed text-yaya-muted md:text-base">
              {product.description}
            </p>

            {/* Especificaciones */}
            <ul className="mt-6 space-y-2.5 border-y border-yaya-wine/10 py-6">
              {product.details.map((detail) => (
                <li
                  key={detail}
                  className="flex items-center gap-3 text-sm text-yaya-wine"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-surface text-yaya-accent">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>

            {/* Botón principal de puente a WhatsApp */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles({
                  variant: "primary",
                  size: "lg",
                  className: "flex-1 py-4",
                })}
              >
                <MessageCircle className="h-4 w-4" />
                <span>
                  {product.isAvailable
                    ? "Pedir por WhatsApp"
                    : "Consultar reposición por WhatsApp"}
                </span>
              </a>
            </div>

            <p className="mt-3 text-xs text-yaya-muted">
              Al hacer clic se abrirá WhatsApp con el nombre y precio de esta
              joya ya escritos para atenderte al instante.
            </p>
          </Reveal>
        </div>

        {/* Productos relacionados */}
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
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </Reveal>
      </main>

      <Footer />
    </div>
  );
}
