"use client";

import Link from "next/link";
import { LayoutDashboard, LogIn, LogOut, User } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

/**
 * Botón contextual en el Navbar:
 * - Visitante: enlace a /login ("Ingresar").
 * - Admin autenticado: acceso directo destacado a /admin ("Panel Admin").
 * - Cliente autenticado: saludo con nombre + botón rápido de cerrar sesión
 *   (se conectará a /mi-cuenta en la Fase 6).
 */
export function NavbarAuthButton() {
  const { user, logout } = useAuth();

  if (user?.role === "admin") {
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

  if (user) {
    const firstName = user.full_name?.trim().split(/\s+/)[0] || "Mi cuenta";
    return (
      <div className="inline-flex items-center gap-1">
        <span
          title={user.email}
          className="inline-flex items-center gap-1.5 rounded-full bg-yaya-white/10 px-3 py-1.5 text-xs font-medium text-yaya-white"
        >
          <User className="h-3.5 w-3.5 text-yaya-gold" />
          <span className="hidden lg:inline">{firstName}</span>
        </span>
        <button
          type="button"
          onClick={() => void logout()}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          className="yaya-transition inline-flex items-center justify-center rounded-full p-1.5 text-yaya-white/75 hover:bg-yaya-white/10 hover:text-yaya-white"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      aria-label="Iniciar sesión"
      title="Iniciar sesión"
      className="yaya-transition inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-yaya-white/80 hover:bg-yaya-white/10 hover:text-yaya-white"
    >
      <LogIn className="h-4 w-4" />
      <span className="hidden xl:inline">Ingresar</span>
    </Link>
  );
}
