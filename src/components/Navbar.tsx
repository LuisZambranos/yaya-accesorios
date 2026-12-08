import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { MOCK_WHATSAPP_PHONE } from "@/data/mockProducts";

const NAV_LINK_CLASS =
  "yaya-transition text-yaya-white/70 hover:text-yaya-white";

export function Navbar() {
  const generalWhatsappUrl = `https://wa.me/${MOCK_WHATSAPP_PHONE}?text=${encodeURIComponent(
    "Hola! Quiero consultar por las joyas de Accesorios Yaya."
  )}`;

  return (
    // La altura total sale de :root; la píldora flota dentro con margen.
    <header className="sticky top-0 z-40 px-3 md:px-6">
      <div className="mx-auto flex h-[var(--navbar-height-mobile)] max-w-7xl items-center md:h-[var(--navbar-height-desktop)]">
        <div className="yaya-nav-glass grid h-[calc(100%-1rem)] w-full grid-cols-[1fr_auto_1fr] items-center rounded-full px-5 md:px-8">
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-7 text-sm md:flex"
          >
            <Link href="/#catalogo" className={NAV_LINK_CLASS}>
              Catálogo
            </Link>
            <Link href="/#catalogo?material=Plata%20925" className={NAV_LINK_CLASS}>
              Plata 925
            </Link>
            <Link
              href="/#catalogo?material=Baño%20de%20Oro%2018k"
              className={NAV_LINK_CLASS}
            >
              Baño de Oro
            </Link>
          </nav>

          {/* Marca centrada (en móvil queda a la izquierda gracias al col-start) */}
          <Link
            href="/"
            className="yaya-transition col-start-1 flex flex-col items-start leading-none hover:opacity-85 md:col-start-2 md:items-center"
          >
            <span className="text-[10px] font-medium uppercase tracking-[0.28em] text-yaya-white/60">
              Accesorios
            </span>
            <span className="font-serif text-3xl font-semibold italic tracking-tight text-yaya-white">
              Yaya<span className="text-yaya-accent-soft">.</span>
            </span>
          </Link>

          <div className="col-start-3 flex items-center justify-end gap-5">
            <Link
              href="/#nosotros"
              className={`${NAV_LINK_CLASS} hidden text-sm md:inline`}
            >
              Esencia
            </Link>
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Escribir por WhatsApp"
              className={buttonStyles({ variant: "light", size: "sm" })}
            >
              <WhatsAppIcon className="h-4 w-4 text-yaya-whatsapp" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
