"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Tags,
  X,
} from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { ApiUser } from "@/lib/apiTypes";

export type AdminTab =
  | "overview"
  | "orders"
  | "inventory"
  | "categories"
  | "settings";

export interface AdminNavItem {
  id: AdminTab;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

interface AdminShellProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  user: ApiUser | null;
  pendingCount: number;
  ordersBadgeCount?: number;
  onLogout: () => void;
  children: ReactNode;
}

/**
 * Contenedor tipo Dashboard para /admin:
 * - Desktop: barra superior limpia + menú lateral izquierdo fijo con los colores Yaya.
 * - Mobile: barra inferior fija tipo app + menú nativo "Más opciones" de abajo hacia arriba.
 */
export function AdminShell({
  activeTab,
  onTabChange,
  user,
  pendingCount,
  ordersBadgeCount = 0,
  onLogout,
  children,
}: AdminShellProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const navItems: AdminNavItem[] = [
    {
      id: "overview",
      label: "Resumen",
      shortLabel: "Inicio",
      icon: LayoutDashboard,
    },
    {
      id: "orders",
      label: "Pedidos",
      shortLabel: "Pedidos",
      icon: ClipboardList,
      badge: ordersBadgeCount > 0 ? ordersBadgeCount : undefined,
    },
    {
      id: "inventory",
      label: "Inventario",
      shortLabel: "Joyas",
      icon: Package,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: "categories",
      label: "Categorías",
      shortLabel: "Categorías",
      icon: Tags,
    },
    {
      id: "settings",
      label: "Configuración",
      shortLabel: "Config.",
      icon: Settings,
    },
  ];

  // Cierra el sheet móvil con Escape y bloquea el scroll del fondo cuando está abierto
  useEffect(() => {
    if (!sheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sheetOpen]);

  function selectTab(tab: AdminTab) {
    onTabChange(tab);
    setSheetOpen(false);
  }

  // En móvil, los 3 accesos principales van fijos en la barra inferior + botón "Más"
  const mobilePrimaryTabs = navItems.slice(0, 3);
  const isMoreActive =
    activeTab === "categories" || activeTab === "settings";

  return (
    <div className="min-h-screen bg-yaya-bg pb-24 text-yaya-wine md:pb-10">
      {/* Header superior del Dashboard */}
      <header className="sticky top-0 z-30 border-b border-yaya-wine/10 bg-yaya-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              onClick={() => selectTab("overview")}
              className="flex items-baseline gap-2"
            >
              <span className="font-serif text-2xl font-semibold italic">
                Yaya<span className="text-yaya-accent">.</span>
              </span>
              <span className="rounded-full bg-yaya-surface px-2.5 py-0.5 text-[11px] font-semibold text-yaya-wine">
                Admin
              </span>
            </Link>
            {user && (
              <span className="font-serif text-base font-medium">
                · Hola,{" "}
                <span className="italic text-yaya-accent">
                  {user.full_name?.trim().split(/\s+/)[0] ||
                    user.email.split("@")[0]}
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className={buttonStyles({ variant: "surface", size: "sm" })}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ver tienda</span>
            </Link>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className={buttonStyles({ variant: "surface", size: "icon-sm" })}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Cuerpo principal: Sidebar Desktop + Contenido */}
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 px-4 pt-5 md:flex-row md:px-6 md:pt-7">
        {/* Sidebar lateral (solo Desktop) */}
        <aside
          aria-label="Menú de administración"
          className="hidden w-56 shrink-0 md:block"
        >
          <div className="sticky top-20 rounded-3xl border border-yaya-wine/10 bg-yaya-white p-3 shadow-sm">
            <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-yaya-muted">
              Administración
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`yaya-transition flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium ${
                      isActive
                        ? "bg-yaya-wine text-yaya-white shadow-sm"
                        : "text-yaya-wine/80 hover:bg-yaya-surface hover:text-yaya-wine"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isActive
                            ? "bg-yaya-accent text-yaya-white"
                            : "bg-yaya-accent/15 text-yaya-accent"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-yaya-wine/10 pt-3">
              <Link
                href="/"
                className="yaya-transition flex items-center gap-3 rounded-2xl px-3.5 py-2 text-xs font-medium text-yaya-muted hover:bg-yaya-surface hover:text-yaya-wine"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Ir a la vitrina</span>
              </Link>
            </div>
          </div>
        </aside>

        {/* Área de contenido */}
        <main className="min-w-0 flex-1 space-y-5">{children}</main>
      </div>

      {/* Barra de navegación inferior fija (solo Mobile) */}
      <nav
        aria-label="Navegación móvil de administración"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-yaya-wine/10 bg-yaya-white/95 backdrop-blur-lg md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
          {mobilePrimaryTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`yaya-transition relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium ${
                  isActive ? "text-yaya-accent" : "text-yaya-muted"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
                {item.badge !== undefined && (
                  <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-yaya-accent" />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            className={`yaya-transition flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium ${
              sheetOpen || isMoreActive ? "text-yaya-accent" : "text-yaya-muted"
            }`}
          >
            <Menu className="h-5 w-5" />
            <span>Más</span>
          </button>
        </div>
      </nav>

      {/* Menú nativo móvil de abajo hacia arriba (Bottom Sheet) */}
      {sheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Más opciones del panel"
          onClick={() => setSheetOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-yaya-wine/35 backdrop-blur-sm md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="yaya-sheet-up w-full max-w-lg rounded-t-3xl border-t border-yaya-wine/10 bg-yaya-bg px-5 pb-8 pt-3 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-yaya-wine/20" />
            <div className="flex items-center justify-between pb-3">
              <span className="font-serif text-xl font-medium text-yaya-wine">
                Más opciones
              </span>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Cerrar menú"
                className={buttonStyles({ variant: "surface", size: "icon-sm" })}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`yaya-transition flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-medium ${
                      isActive
                        ? "bg-yaya-wine text-yaya-white"
                        : "bg-yaya-surface text-yaya-wine"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isActive
                            ? "bg-yaya-accent text-yaya-white"
                            : "bg-yaya-accent/15 text-yaya-accent"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  href="/"
                  onClick={() => setSheetOpen(false)}
                  className={buttonStyles({
                    variant: "light",
                    size: "md",
                    className: "border border-yaya-wine/10",
                  })}
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Ver tienda</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setSheetOpen(false);
                    onLogout();
                  }}
                  className={buttonStyles({
                    variant: "surface",
                    size: "md",
                    className: "text-yaya-accent",
                  })}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
