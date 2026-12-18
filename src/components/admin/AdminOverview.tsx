"use client";

import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Images,
  Mail,
  Package,
  Plus,
  Tags,
  Truck,
} from "lucide-react";
import { AdminTab } from "@/components/admin/AdminShell";
import { buttonStyles } from "@/components/ui/Button";
import {
  ApiAdminOrderStats,
  ApiCategory,
  ApiProduct,
} from "@/lib/apiTypes";

interface AdminOverviewProps {
  products: ApiProduct[];
  categories: ApiCategory[];
  orderStats: ApiAdminOrderStats | null;
  contactEmail: string;
  onNavigate: (tab: AdminTab) => void;
  onOpenNewProduct: () => void;
  onOpenBulkUpload: () => void;
  onOpenPendingReview: () => void;
}

/**
 * Vista Resumen del Dashboard Admin con KPIs de pedidos y catálogo.
 */
export function AdminOverview({
  products,
  categories,
  orderStats,
  contactEmail,
  onNavigate,
  onOpenNewProduct,
  onOpenBulkUpload,
  onOpenPendingReview,
}: AdminOverviewProps) {
  const total = products.length;
  const available = products.filter((p) => p.is_available).length;
  const pending = products.filter((p) => p.needs_review).length;
  const featured = products.filter((p) => p.is_featured).length;

  const cards = [
    {
      label: "Total de joyas",
      value: total,
      hint: `${featured} destacadas en portada`,
      icon: Package,
      tone: "bg-yaya-surface text-yaya-wine",
      onClick: () => onNavigate("inventory"),
    },
    {
      label: "Disponibles",
      value: available,
      hint: `${total - available} marcadas agotadas`,
      icon: CheckCircle2,
      tone: "bg-yaya-success/15 text-yaya-wine",
      onClick: () => onNavigate("inventory"),
    },
    {
      label: "Por revisar",
      value: pending,
      hint: pending > 0 ? "Stock inicial por confirmar" : "Todo el catálogo al día",
      icon: AlertCircle,
      tone:
        pending > 0
          ? "bg-yaya-accent/15 text-yaya-accent"
          : "bg-yaya-surface text-yaya-muted",
      onClick: onOpenPendingReview,
    },
    {
      label: "Categorías",
      value: categories.length,
      hint: "Organizan tu vitrina",
      icon: Tags,
      tone: "bg-yaya-gold/15 text-yaya-wine",
      onClick: () => onNavigate("categories"),
    },
  ];

  const orderCards = [
    {
      label: "Solicitudes nuevas",
      value: orderStats?.pending ?? 0,
      hint: "Esperando revisión",
      icon: ClipboardList,
      tone:
        (orderStats?.pending ?? 0) > 0
          ? "bg-emerald-600/15 text-emerald-900"
          : "bg-yaya-surface text-yaya-muted",
    },
    {
      label: "Consultando proveedor",
      value: orderStats?.checking_supplier ?? 0,
      hint: "Piezas bajo pedido",
      icon: Clock,
      tone: "bg-yaya-gold/15 text-yaya-wine",
    },
    {
      label: "Listas para entrega",
      value: orderStats?.ready ?? 0,
      hint: `${orderStats?.completed ?? 0} realizadas`,
      icon: Truck,
      tone: "bg-yaya-accent/15 text-yaya-accent",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-medium">Resumen</h1>
          <p className="mt-1 text-xs text-yaya-muted">
            Estado actual de tu vitrina y accesos rápidos para administrar tu tienda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenBulkUpload}
            className={buttonStyles({ variant: "surface", size: "md" })}
          >
            <Images className="h-4 w-4 text-yaya-accent" />
            <span>Carga masiva</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewProduct}
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            <Plus className="h-4 w-4" />
            <span>Nueva joya</span>
          </button>
        </div>
      </div>

      {!contactEmail.trim() && (
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="flex w-full items-center gap-3 rounded-3xl border border-yaya-gold/50 bg-yaya-gold/15 px-4 py-3 text-left text-xs text-yaya-wine transition-colors hover:bg-yaya-gold/25"
        >
          <Mail className="h-4 w-4 shrink-0 text-yaya-accent" />
          <span>
            <strong>Configura tu correo receptor:</strong> agrega tu email en{" "}
            <span className="underline">Configuración</span> para recibir cada
            nueva solicitud al instante.
          </span>
        </button>
      )}

      {/* KPIs de Pedidos */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {orderCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate("orders")}
              className="yaya-transition group rounded-3xl border border-yaya-wine/10 bg-yaya-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:border-yaya-wine/25 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-yaya-muted">
                  {card.label}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-2xl ${card.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold leading-none text-yaya-wine">
                {card.value}
              </p>
              <p className="mt-1.5 text-[11px] text-yaya-muted">{card.hint}</p>
            </button>
          );
        })}
      </div>

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="yaya-transition flex flex-col justify-between rounded-3xl border border-yaya-wine/10 bg-yaya-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:shadow-md sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-yaya-muted">
                  {card.label}
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-yaya-muted">{card.hint}</p>
            </button>
          );
        })}
      </div>

      {/* Desglose por categoría */}
      {categories.length > 0 && (
        <section className="rounded-3xl border border-yaya-wine/10 bg-yaya-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-medium">
              Distribución por categoría
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("categories")}
              className="text-xs font-medium text-yaya-accent hover:underline"
            >
              Gestionar
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {categories.map((cat) => {
              const count = products.filter(
                (p) => p.category_id === cat.id,
              ).length;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div
                  key={cat.id}
                  className="rounded-2xl bg-yaya-surface/75 px-4 py-3"
                >
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span>{cat.name}</span>
                    <span className="text-yaya-muted">
                      {count} joyas ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-yaya-white">
                    <div
                      className="h-full rounded-full bg-yaya-wine transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
