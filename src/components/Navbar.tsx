import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { MOCK_WHATSAPP_PHONE } from "@/data/mockProducts";

export function Navbar() {
  const generalWhatsappUrl = `https://wa.me/${MOCK_WHATSAPP_PHONE}?text=${encodeURIComponent(
    "Hola! Quiero consultar por las joyas de Accesorios Yaya."
  )}`;

  return (
    <header className="sticky top-0 z-40 bg-yaya-bg/85 backdrop-blur-md">
      {/* Altura controlada desde :root (--navbar-height-mobile / --navbar-height-desktop) */}
      <div className="mx-auto flex h-[var(--navbar-height-mobile)] max-w-7xl items-center justify-between px-5 md:h-[var(--navbar-height-desktop)] md:px-8">
        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-7 text-sm text-yaya-muted md:flex"
        >
          <Link href="/#catalogo" className="yaya-transition hover:text-yaya-wine">
            Catálogo
          </Link>
          <Link
            href="/#catalogo?material=Plata%20925"
            className="yaya-transition hover:text-yaya-wine"
          >
            Plata 925
          </Link>
          <Link
            href="/#catalogo?material=Baño%20de%20Oro%2018k"
            className="yaya-transition hover:text-yaya-wine"
          >
            Baño de Oro
          </Link>
        </nav>

        <Link
          href="/"
          className="yaya-transition flex flex-col items-center leading-none hover:opacity-80"
        >
          <span className="text-[10px] font-medium uppercase tracking-[0.28em] text-yaya-muted">
            Accesorios
          </span>
          <span className="font-serif text-3xl font-semibold italic tracking-tight text-yaya-wine">
            Yaya<span className="text-yaya-accent">.</span>
          </span>
        </Link>

        <div className="flex items-center gap-5">
          <Link
            href="/#nosotros"
            className="yaya-transition hidden text-sm text-yaya-muted hover:text-yaya-wine md:inline"
          >
            Esencia
          </Link>
          <a
            href={generalWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonStyles({ variant: "primary", size: "sm" })}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </header>
  );
}
