"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { CatalogProduct } from "@/lib/catalog";
import { formatCLP } from "@/lib/format";
import {
  expandSearchToken,
  normalizeSearchText,
  scoreProductMatch,
  tokenizeQuery,
} from "@/lib/search";

interface SearchAutocompleteProps {
  products: CatalogProduct[];
  value: string;
  onChange: (value: string) => void;
  maxSuggestions?: number;
  autoFocus?: boolean;
  className?: string;
  onSelectProduct?: () => void;
}

/** Resalta en negrita cada palabra o variante que coincide con la búsqueda. */
function Highlight({ text, tokens }: { text: string; tokens: string[] }) {
  if (tokens.length === 0) return <>{text}</>;

  const normalized = normalizeSearchText(text);
  const variants = tokens.flatMap(expandSearchToken);

  let bestStart = -1;
  let bestLen = 0;
  for (const variant of variants) {
    const idx = normalized.indexOf(variant);
    if (idx !== -1 && (bestStart === -1 || idx < bestStart)) {
      bestStart = idx;
      bestLen = variant.length;
    }
  }

  if (bestStart === -1) return <>{text}</>;
  const end = bestStart + bestLen;
  return (
    <>
      {text.slice(0, bestStart)}
      <mark className="bg-transparent font-semibold text-yaya-wine">
        {text.slice(bestStart, end)}
      </mark>
      <Highlight text={text.slice(end)} tokens={tokens} />
    </>
  );
}

export function SearchAutocomplete({
  products,
  value,
  onChange,
  maxSuggestions = 6,
  autoFocus = false,
  className = "w-full md:w-80",
  onSelectProduct,
}: SearchAutocompleteProps) {
  const router = useRouter();
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const tokens = useMemo(() => tokenizeQuery(value), [value]);

  const suggestions = useMemo(() => {
    if (tokens.length === 0) return [];
    return products
      .map((product) => ({
        product,
        score: scoreProductMatch(product, value),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSuggestions)
      .map((entry) => entry.product);
  }, [products, value, tokens.length, maxSuggestions]);

  const showPanel = isOpen && tokens.length > 0;

  // Cierra el panel al hacer clic fuera del buscador
  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function goTo(product: CatalogProduct) {
    setIsOpen(false);
    onSelectProduct?.();
    router.push(`/producto/${product.slug}`);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (!suggestions.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1,
      );
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      goTo(suggestions[activeIndex]);
    }
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-yaya-muted" />
      <input
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Buscar joya o código (ej. CO195)…"
        className="w-full rounded-full border border-yaya-wine/15 bg-yaya-white py-2.5 pl-9 pr-8 text-xs text-yaya-wine outline-none transition-colors focus:border-yaya-wine [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            setActiveIndex(-1);
          }}
          aria-label="Limpiar búsqueda"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-yaya-muted hover:text-yaya-wine"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {showPanel && (
        <ul
          id={listId}
          role="listbox"
          className="yaya-filter-enter absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-yaya-wine/10 bg-yaya-white p-1.5 shadow-xl"
        >
          {suggestions.length === 0 ? (
            <li className="px-3 py-4 text-center text-xs text-yaya-muted">
              Sin resultados para &ldquo;{value.trim()}&rdquo;
            </li>
          ) : (
            suggestions.map((product, index) => (
              <li
                key={product.id}
                role="option"
                aria-selected={index === activeIndex}
              >
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => goTo(product)}
                  className={`yaya-transition flex w-full items-center gap-3 rounded-xl p-2 text-left ${
                    index === activeIndex ? "bg-yaya-surface" : ""
                  }`}
                >
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-yaya-white">
                    <Image
                      src={product.image}
                      alt=""
                      fill
                      sizes="44px"
                      className="object-contain"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs text-yaya-muted">
                      <Highlight text={product.sku} tokens={tokens} /> ·{" "}
                      {product.categoryName}
                    </span>
                    <span className="block truncate font-serif text-sm text-yaya-wine">
                      <Highlight text={product.name} tokens={tokens} />
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-yaya-wine">
                    {formatCLP(product.priceClp)}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
