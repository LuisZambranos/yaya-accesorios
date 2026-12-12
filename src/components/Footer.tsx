import Link from "next/link";
import { HealthStatusPill } from "@/components/HealthStatusPill";

export function Footer() {
  return (
    <footer className="border-t border-yaya-wine/10 bg-yaya-bg">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-5 py-10 text-center md:flex-row md:px-8 md:text-left">
        <div>
          <Link
            href="/"
            className="font-serif text-2xl font-semibold italic text-yaya-wine"
          >
            Accesorios Yaya<span className="text-yaya-accent">.</span>
          </Link>
          <p className="mt-1 text-xs text-yaya-muted">
            Baño de Oro y Plata 925 · Joyas que realzan tu estilo.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 md:items-end">
          <HealthStatusPill />
          <div className="flex items-center gap-3 text-[11px] text-yaya-muted/80">
            <span>Precios en CLP</span>
            <span>·</span>
            <Link
              href="/admin"
              className="yaya-transition underline-offset-4 hover:text-yaya-wine hover:underline"
            >
              Panel Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
