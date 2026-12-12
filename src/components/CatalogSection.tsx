"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { buttonStyles } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { CatalogCategory, CatalogProduct } from "@/lib/catalog";

interface CatalogSectionProps {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  whatsappPhone: string;
}

export function CatalogSection({
  categories,
  products,
  whatsappPhone,
}: CatalogSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("todo");
  const [selectedMaterial, setSelectedMaterial] = useState<string>("Todos");

  const availableMaterials = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.material)));
    return ["Todos", ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchCategory =
        selectedCategory === "todo" || item.categorySlug === selectedCategory;
      const matchMaterial =
        selectedMaterial === "Todos" || item.material === selectedMaterial;
      return matchCategory && matchMaterial;
    });
  }, [products, selectedCategory, selectedMaterial]);

  const countByCategory = useMemo(() => {
    const counts: Record<string, number> = { todo: 0 };
    for (const item of products) {
      if (selectedMaterial !== "Todos" && item.material !== selectedMaterial) {
        continue;
      }
      counts.todo += 1;
      counts[item.categorySlug] = (counts[item.categorySlug] ?? 0) + 1;
    }
    return counts;
  }, [products, selectedMaterial]);

  const tabs = [
    { slug: "todo", name: "Todo" },
    ...categories.map((c) => ({ slug: c.slug, name: c.name })),
  ];

  return (
    <section
      id="catalogo"
      className="mx-auto max-w-7xl scroll-mt-20 px-5 py-10 md:px-8 md:py-16"
    >
      <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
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
                onClick={() => setSelectedCategory(tab.slug)}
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

        {availableMaterials.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {availableMaterials.map((material) => {
              const isActive = selectedMaterial === material;
              return (
                <button
                  key={material}
                  type="button"
                  onClick={() => setSelectedMaterial(material)}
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
          key={`empty-${selectedCategory}-${selectedMaterial}`}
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
              : "Prueba cambiando la categoría o el material para ver todo nuestro catálogo disponible."}
          </p>
          {products.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("todo");
                setSelectedMaterial("Todos");
              }}
              className={buttonStyles({ variant: "primary", size: "md", className: "mt-6" })}
            >
              Ver todo el catálogo
            </button>
          )}
        </div>
      ) : (
        <div
          key={`${selectedCategory}-${selectedMaterial}`}
          className="yaya-filter-enter mt-8 grid grid-cols-2 gap-4 md:mt-10 md:grid-cols-3 md:gap-6 lg:grid-cols-4"
        >
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              whatsappPhone={whatsappPhone}
              priority={index < 4}
            />
          ))}
        </div>
      )}
    </section>
  );
}
