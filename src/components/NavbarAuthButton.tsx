"use client";

import Link from "next/link";
import { LayoutDashboard, LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

/**
 * Botón contextual en el Navbar:
 * - Visitante: enlace a /login ("Ingresar").
 * - Admin: botón claro "Panel Admin" (/admin).
 * - Cliente: botón claro "Mi panel" (/mi-cuenta).
 * El nombre del usuario ya no es un enlace ambiguo: el acceso es un botón explícito.
 */
export function NavbarAuthButton() {
  const { user, logout } = useAuth();

  if (user) {
    const isAdmin = user.role === "admin";
    const firstName = user.full_name?.trim().split(/\s+/)[0];
    return (
      <div className="inline-flex items-center gap-1">
        <Link
          href={isAdmin ? "/admin" : "/mi-cuenta"}
          aria-label={isAdmin ? "Ir al Panel Admin" : "Ir a mi panel"}
          title={
            firstName ? `${firstName} · ${isAdmin ? "Panel Admin" : "Mi panel"}` : undefined
          }
          className="yaya-transition inline-flex items-center gap-1.5 rounded-full bg-yaya-accent px-3 py-1.5 text-xs font-semibold text-yaya-white shadow-sm hover:opacity-90"
        >
          <LayoutDashboard className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {isAdmin ? "Panel Admin" : "Mi panel"}
          </span>
        </Link>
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
