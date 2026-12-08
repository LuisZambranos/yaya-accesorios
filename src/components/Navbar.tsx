import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { MOCK_WHATSAPP_PHONE } from "@/data/mockProducts";

export function Navbar() {
  const generalWhatsappUrl = `https://wa.me/${MOCK_WHATSAPP_PHONE}?text=${encodeURIComponent(
    "Hola! Quiero consultar por las joyas de Accesorios Yaya."
  )}`;

  return (
    <header className="sticky top-0 z-40 bg-yaya-bg/85 backdrop-blur-md">
      {/* Altura fija (4.5rem móvil / 5rem desktop): el hero la descuenta para calzar en 100svh */}
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-5 md:h-20 md:px-8">
        {/* Enlaces izquierdos minimalistas */}
        <nav aria-label="Navegación principal" className="hidden items-center gap-7 text-sm text-yaya-muted md:flex">
          <Link href="/#catalogo" className="transition-colors hover:text-yaya-wine">
            Catálogo
          </Link>
          <Link href="/#catalogo?material=Plata%20925" className="transition-colors hover:text-yaya-wine">
            Plata 925
          </Link>
          <Link href="/#catalogo?material=Baño%20de%20Oro%2018k" className="transition-colors hover:text-yaya-wine">
            Baño de Oro
          </Link>
        </nav>

        {/* Marca centrada */}
        <Link
          href="/"
          className="flex flex-col items-center leading-none transition-opacity hover:opacity-85"
        >
          <span className="text-[10px] font-medium uppercase tracking-[0.28em] text-yaya-muted">
            Accesorios
          </span>
          <span className="font-serif text-3xl font-semibold italic tracking-tight text-yaya-wine">
            Yaya<span className="text-yaya-accent">.</span>
          </span>
        </Link>

        {/* Enlaces derechos + CTA WhatsApp */}
        <div className="flex items-center gap-5">
          <Link
            href="/#nosotros"
            className="hidden text-sm text-yaya-muted transition-colors hover:text-yaya-wine md:inline"
          >
            Esencia
          </Link>
          <a
            href={generalWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-yaya-wine px-4 py-2 text-xs font-medium text-yaya-white transition-colors duration-300 ease-editorial hover:bg-yaya-wine-hover md:px-5 md:py-2.5"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </header>
  );
}
