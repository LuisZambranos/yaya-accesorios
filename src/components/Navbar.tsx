import Link from "next/link";
import { CartNavbarButton } from "@/components/CartNavbarButton";
import { NavbarAuthButton } from "@/components/NavbarAuthButton";
import { NavbarSearch } from "@/components/NavbarSearch";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { buildGeneralWhatsAppUrl, CatalogProduct } from "@/lib/catalog";

interface NavbarProps {
  whatsappPhone?: string;
  storeName?: string;
  products?: CatalogProduct[];
}

const NAV_LINK_CLASS =
  "yaya-transition text-yaya-white/70 hover:text-yaya-white";

export function Navbar({
  whatsappPhone = "56912345678",
  storeName = "Accesorios Yaya",
  products = [],
}: NavbarProps) {
  const generalWhatsappUrl = buildGeneralWhatsAppUrl(whatsappPhone, storeName);

  return (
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
            <Link href="/#catalogo" className={NAV_LINK_CLASS}>
              Plata 925
            </Link>
            <Link href="/#catalogo" className={NAV_LINK_CLASS}>
              Baño de Oro
            </Link>
          </nav>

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

          <div className="col-start-3 flex items-center justify-end gap-3 md:gap-4">
            <Link
              href="/#nosotros"
              className={`${NAV_LINK_CLASS} hidden text-sm md:inline`}
            >
              Esencia
            </Link>
            {products.length > 0 && <NavbarSearch products={products} />}
            <NavbarAuthButton />
            <CartNavbarButton whatsappPhone={whatsappPhone} />
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Escribir por WhatsApp"
              className={buttonStyles({ variant: "light", size: "sm" })}
            >
              <WhatsAppIcon className="h-4 w-4 text-yaya-whatsapp" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
