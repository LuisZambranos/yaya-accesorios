"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { SearchAutocomplete } from "@/components/SearchAutocomplete";
import { CatalogProduct } from "@/lib/catalog";

interface NavbarSearchProps {
  products: CatalogProduct[];
}

export function NavbarSearch({ products }: NavbarSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (isOpen && !wrapperRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div ref={wrapperRef} className="flex items-center">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Cerrar buscador" : "Buscar joyas"}
        aria-expanded={isOpen}
        className="yaya-transition inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm text-yaya-white/80 hover:bg-yaya-white/10 hover:text-yaya-white"
      >
        {isOpen ? (
          <X className="h-4 w-4" />
        ) : (
          <Search className="h-4 w-4" />
        )}
        <span className="hidden lg:inline">Buscar</span>
      </button>

      {isOpen && (
        <div className="yaya-filter-enter fixed inset-x-3 top-[var(--navbar-height-mobile)] z-40 mx-auto max-w-xl md:top-[var(--navbar-height-desktop)]">
          <div className="yaya-nav-glass rounded-3xl p-3 shadow-2xl">
            <SearchAutocomplete
              products={products}
              value={query}
              onChange={setQuery}
              autoFocus
              className="w-full"
              onSelectProduct={() => {
                setIsOpen(false);
                setQuery("");
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
