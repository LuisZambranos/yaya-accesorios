"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, LogIn } from "lucide-react";

/**
 * Botón contextual en el Navbar:
 * - Visitante: enlace discreto a /admin/login ("Ingresar").
 * - Admin autenticado: acceso directo destacado a /admin ("Panel Admin").
 */
export function NavbarAuthButton() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/me", { credentials: "include" })
      .then((res) => {
        if (active && res.ok) {
          setIsAdmin(true);
        }
      })
      .catch(() => {
        // Sin sesión activa
      });
    return () => {
      active = false;
    };
  }, []);

  if (isAdmin) {
    return (
      <Link
        href="/admin"
        aria-label="Ir al Panel Admin"
        className="yaya-transition inline-flex items-center gap-1.5 rounded-full bg-yaya-accent px-3 py-1.5 text-xs font-semibold text-yaya-white shadow-sm hover:opacity-90"
      >
        <LayoutDashboard className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Panel Admin</span>
      </Link>
    );
  }

  return (
    <Link
      href="/admin/login"
      aria-label="Iniciar sesión"
      title="Iniciar sesión"
      className="yaya-transition inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-yaya-white/80 hover:bg-yaya-white/10 hover:text-yaya-white"
    >
      <LogIn className="h-4 w-4" />
      <span className="hidden xl:inline">Ingresar</span>
    </Link>
  );
}
