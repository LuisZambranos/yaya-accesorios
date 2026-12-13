"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { SearchAutocomplete } from "@/components/SearchAutocomplete";
import { buttonStyles } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { CatalogCategory, CatalogProduct } from "@/lib/catalog";
import { matchesProductQuery, scoreProductMatch } from "@/lib/search";

interface CatalogSectionProps {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  whatsappPhone: string;
}

const PAGE_STEP = 24;

export function CatalogSection({
  categories,
  products,
  whatsappPhone,
}: CatalogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("todo");
  const [selectedMaterial, setSelectedMaterial] = useState<string>("Todos");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_STEP);

  const availableMaterials = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.material)));
    return ["Todos", ...unique];
  }, [products]);

  const trimmedQuery = searchQuery.trim();

  const filteredProducts = useMemo(() => {
    const matched = products.filter((item) => {
      const matchCategory =
        selectedCategory === "todo" || item.categorySlug === selectedCategory;
      const matchMaterial =
        selectedMaterial === "Todos" || item.material === selectedMaterial;
      const matchQuery = !trimmedQuery || matchesProductQuery(item, trimmedQuery);
      return matchCategory && matchMaterial && matchQuery;
    });

    if (!trimmedQuery) return matched;
    return [...matched].sort(
      (a, b) =>
        scoreProductMatch(b, trimmedQuery) - scoreProductMatch(a, trimmedQuery),
    );
  }, [products, selectedCategory, selectedMaterial, trimmedQuery]);

  const countByCategory = useMemo(() => {
    const counts: Record<string, number> = { todo: 0 };
    for (const item of products) {
      if (selectedMaterial !== "Todos" && item.material !== selectedMaterial) {
        continue;
      }
      if (trimmedQuery && !matchesProductQuery(item, trimmedQuery)) {
        continue;
      }
      counts.todo += 1;
      counts[item.categorySlug] = (counts[item.categorySlug] ?? 0) + 1;
    }
    return counts;
  }, [products, selectedMaterial, trimmedQuery]);

  const tabs = [
    { slug: "todo", name: "Todo" },
    ...categories.map((c) => ({ slug: c.slug, name: c.name })),
  ];

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;

  return (
    <section
      id="catalogo"
      className="mx-auto max-w-7xl scroll-mt-20 px-5 py-10 md:px-8 md:py-16"
    >
      <Reveal className="flex flex-col gap-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div
            role="tablist"
            aria-label="Filtrar por categoría"
            className="flex flex-wrap items-baseline gap-x-6 gap-y-2 md:gap-x-9"
          >
            {tabs.map((tab) => {
              const isActive = selectedCategory === tab.slug;
              const count = countByCategory[tab.slug] ?? 0;

              return (
                <button
                  key={tab.slug}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(tab.slug);
                    setVisibleCount(PAGE_STEP);
                  }}
                  className={`yaya-transition group inline-flex items-start font-serif text-3xl md:text-5xl ${
                    isActive
                      ? "font-medium text-yaya-wine"
                      : "font-normal text-yaya-wine/30 hover:text-yaya-wine/65"
                  }`}
                >
                  <span>{tab.name}</span>
                  <sup className="ml-1 mt-2 font-sans text-xs font-medium text-yaya-muted">
                    {count}
                  </sup>
                </button>
              );
            })}
          </div>

          {/* Buscador interactivo: filtra la grilla y sugiere joyas mientras se escribe */}
          <SearchAutocomplete
            products={products}
            value={searchQuery}
            onChange={(value) => {
              setSearchQuery(value);
              setVisibleCount(PAGE_STEP);
            }}
          />
        </div>

        {availableMaterials.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {availableMaterials.map((material) => {
              const isActive = selectedMaterial === material;
              return (
                <button
                  key={material}
                  type="button"
                  onClick={() => {
                    setSelectedMaterial(material);
                    setVisibleCount(PAGE_STEP);
                  }}
                  className={buttonStyles({
                    variant: isActive ? "primary" : "surface",
                    size: "sm",
                  })}
                >
                  {material}
                </button>
              );
            })}
          </div>
        )}
      </Reveal>

      {filteredProducts.length === 0 ? (
        <div
          key={`empty-${selectedCategory}-${selectedMaterial}-${trimmedQuery}`}
          className="yaya-filter-enter mt-10 rounded-3xl bg-yaya-surface px-6 py-16 text-center"
        >
          <p className="font-serif text-2xl text-yaya-wine">
            {products.length === 0
              ? "Muy pronto nuevas joyas"
              : "No encontramos piezas con ese filtro"}
          </p>
          <p className="mt-2 text-sm text-yaya-muted">
            {products.length === 0
              ? "Estamos cargando nuestro catálogo. Vuelve en unos minutos o escríbenos por WhatsApp."
              : "Prueba cambiando la categoría, el material o el término de búsqueda."}
          </p>
          {products.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("todo");
                setSelectedMaterial("Todos");
                setSearchQuery("");
                setVisibleCount(PAGE_STEP);
              }}
              className={buttonStyles({
                variant: "primary",
                size: "md",
                className: "mt-6",
              })}
            >
              Ver todo el catálogo
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            key={`${selectedCategory}-${selectedMaterial}-${trimmedQuery}`}
            className="yaya-filter-enter mt-8 grid grid-cols-2 gap-4 md:mt-10 md:grid-cols-3 md:gap-6 lg:grid-cols-4"
          >
            {visibleProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                whatsappPhone={whatsappPhone}
                priority={index < 4}
              />
            ))}
          </div>

          {hasMore && (
            <div className="mt-10 flex flex-col items-center gap-2">
              <p className="text-xs text-yaya-muted">
                Mostrando {visibleProducts.length} de {filteredProducts.length} joyas
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
                className={buttonStyles({ variant: "secondary", size: "lg" })}
              >
                Ver más joyas
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
