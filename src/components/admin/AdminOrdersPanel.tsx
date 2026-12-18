"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  ExternalLink,
  Search,
  Send,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/Toast";
import { ApiError, apiFetchJson } from "@/lib/apiClient";
import {
  ApiAdminOrder,
  ApiAdminOrderStats,
  OrderStatus,
} from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/orderStatus";
import {
  ADMIN_CUSTOMER_TEMPLATES,
  buildAdminToCustomerWhatsAppUrl,
  buildAdminToSupplierWhatsAppText,
  buildAdminToSupplierWhatsAppUrl,
} from "@/lib/whatsappTemplates";

interface AdminOrdersPanelProps {
  orders: ApiAdminOrder[];
  stats: ApiAdminOrderStats | null;
  initialOrderCode?: string | null;
  onOrderUpdated: (updated: ApiAdminOrder) => void;
}

const STATUS_FILTER_OPTIONS: { id: "all" | OrderStatus; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "pending", label: "Recibidas" },
  { id: "checking_supplier", label: "Consultando prov." },
  { id: "confirmed", label: "Confirmadas" },
  { id: "in_preparation", label: "En prep." },
  { id: "ready", label: "Listas" },
  { id: "completed", label: "Realizadas" },
  { id: "cancelled", label: "Canceladas" },
];

export function AdminOrdersPanel({
  orders,
  stats,
  initialOrderCode,
  onOrderUpdated,
}: AdminOrdersPanelProps) {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [onlyOnDemand, setOnlyOnDemand] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(() => {
    if (!initialOrderCode) return null;
    const match = orders.find(
      (o) => o.order_code.toUpperCase() === initialOrderCode.toUpperCase()
    );
    return match?.id ?? null;
  });

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  // Estado local del modal de detalle
  const [nextStatus, setNextStatus] = useState<OrderStatus>("pending");
  const [statusNote, setStatusNote] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  function openOrderDetail(order: ApiAdminOrder) {
    setSelectedOrderId(order.id);
    setNextStatus(order.status);
    setStatusNote("");
    setNotifyCustomer(true);
    setAdminNotes(order.admin_notes ?? "");
  }

  async function handleCopy(key: string, label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(`${label} copiado`);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      toast.error("No se pudo copiar");
    }
  }

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (onlyOnDemand && !order.has_on_demand_items) return false;
      if (!q) return true;
      return (
        order.order_code.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q) ||
        order.customer_phone.toLowerCase().includes(q) ||
        order.customer_email.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, onlyOnDemand, search]);

  async function handleSaveStatus() {
    if (!selectedOrder) return;
    setSavingStatus(true);
    try {
      const updated = await apiFetchJson<ApiAdminOrder>(
        `/api/v1/admin/orders/${selectedOrder.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: nextStatus,
            note: statusNote.trim() || null,
            notify_customer: notifyCustomer,
          }),
        },
        { errorFallback: "No se pudo actualizar el estado" }
      );
      onOrderUpdated(updated);
      setStatusNote("");
      setSelectedOrderId(null);
      toast.success(
        `Solicitud ${updated.order_code} actualizada a "${ORDER_STATUS_META[updated.status].label}"`
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : "Error al actualizar");
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleSaveAdminNotes() {
    if (!selectedOrder) return;
    setSavingNotes(true);
    try {
      const updated = await apiFetchJson<ApiAdminOrder>(
        `/api/v1/admin/orders/${selectedOrder.id}/notes`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            admin_notes: adminNotes.trim() || null,
          }),
        },
        { errorFallback: "No se pudieron guardar las notas" }
      );
      onOrderUpdated(updated);
      toast.success("Notas internas guardadas");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.detail : "Error al guardar");
    } finally {
      setSavingNotes(false);
    }
  }

  const countsByStatus = useMemo(() => {
    const counts: Record<"all" | OrderStatus, number> = {
      all: orders.length,
      pending: 0,
      checking_supplier: 0,
      confirmed: 0,
      in_preparation: 0,
      ready: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl font-medium">Pedidos y Solicitudes</h1>
        <p className="mt-1 text-xs text-yaya-muted">
          {stats
            ? `${stats.active_total} solicitudes activas · ${stats.completed} realizadas`
            : `${orders.length} solicitudes registradas`}
        </p>
      </div>

      {/* Cuadrícula pegada a ancho completo con conteos y colores por estado */}
      <div
        role="tablist"
        aria-label="Filtrar pedidos por estado"
        className="grid grid-cols-2 gap-1 rounded-3xl bg-yaya-surface p-1.5 sm:grid-cols-4 2xl:grid-cols-8"
      >
        {STATUS_FILTER_OPTIONS.map((opt) => {
          const isActive = statusFilter === opt.id;
          const count = countsByStatus[opt.id];
          const meta = opt.id === "all" ? null : ORDER_STATUS_META[opt.id];

          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setStatusFilter(opt.id)}
              className={`yaya-transition flex items-center justify-between gap-1.5 rounded-2xl px-2.5 py-2 text-left text-[11px] font-semibold ${
                isActive
                  ? meta
                    ? meta.badgeClass
                    : "bg-yaya-wine text-yaya-white shadow-sm"
                  : "bg-yaya-white/75 text-yaya-wine hover:bg-yaya-white"
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                {meta && (
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      isActive ? "bg-white/90" : meta.dotClass
                    }`}
                  />
                )}
                <span className="whitespace-nowrap">{opt.label}</span>
              </span>
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-yaya-surface text-yaya-wine"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Buscador + Filtro rápido Bajo pedido */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-yaya-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código (YAYA-0001), nombre, teléfono o correo…"
            className="w-full rounded-full border border-yaya-wine/15 bg-yaya-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-yaya-wine"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlyOnDemand((prev) => !prev)}
          className={buttonStyles({
            variant: onlyOnDemand ? "primary" : "surface",
            size: "md",
            className: "shrink-0",
          })}
        >
          Solo bajo pedido
        </button>
      </div>

      {/* Listado de solicitudes */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl bg-yaya-surface px-6 py-12 text-center">
          <p className="font-serif text-2xl">Sin solicitudes para este filtro</p>
          <p className="mt-1 text-xs text-yaya-muted">
            Cuando un cliente envíe una solicitud desde la tienda, aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const statusMeta =
              ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending;
            const totalQty = order.items.reduce((acc, i) => acc + i.quantity, 0);

            return (
              <article
                key={order.id}
                onClick={() => openOrderDetail(order)}
                className="yaya-transition cursor-pointer rounded-3xl border border-yaya-wine/15 bg-yaya-white p-4 shadow-sm hover:border-yaya-wine/35 hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-xl font-semibold">
                        {order.order_code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                      {order.has_on_demand_items && (
                        <Badge variant="gold">Bajo pedido</Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-yaya-wine">
                      {order.customer_name}{" "}
                      <span className="font-normal text-yaya-muted">
                        · {order.customer_phone} · {totalQty}{" "}
                        {totalQty === 1 ? "pieza" : "piezas"}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-yaya-muted">
                      {new Date(order.created_at).toLocaleString("es-CL", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="font-serif text-2xl font-bold text-yaya-accent">
                      {formatCLP(order.total_clp)}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-medium text-yaya-wine underline underline-offset-4">
                      Gestionar →
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal / Drawer de detalle de solicitud */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detalle de solicitud ${selectedOrder.order_code}`}
          onClick={() => setSelectedOrderId(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-yaya-wine/40 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-4xl bg-yaya-bg p-6 text-yaya-wine shadow-2xl sm:rounded-4xl"
          >
            {/* Cabecera del modal */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-3xl font-semibold">
                    {selectedOrder.order_code}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `order-${selectedOrder.id}`,
                        "ID",
                        selectedOrder.order_code
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-yaya-surface px-2.5 py-1 text-[11px] font-medium"
                  >
                    {copiedKey === `order-${selectedOrder.id}` ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>Copiar ID</span>
                  </button>
                  <span
                    className={`rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                      ORDER_STATUS_META[selectedOrder.status].badgeClass
                    }`}
                  >
                    {ORDER_STATUS_META[selectedOrder.status].label}
                  </span>
                </div>
                <p className="mt-1 text-xs text-yaya-muted">
                  {selectedOrder.customer_name} · {selectedOrder.customer_phone} ·{" "}
                  {selectedOrder.customer_email}
                </p>
                {selectedOrder.customer_notes && (
                  <p className="mt-2 rounded-2xl bg-yaya-surface px-3.5 py-2 text-xs">
                    <strong>Nota cliente:</strong> {selectedOrder.customer_notes}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Cerrar detalle"
                className={buttonStyles({ variant: "surface", size: "icon-sm" })}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Plantillas WhatsApp al cliente + consulta proveedor */}
            <div className="mt-5 rounded-3xl bg-yaya-surface p-4">
              <p className="text-xs font-semibold">
                Responder por WhatsApp al cliente ({selectedOrder.customer_phone})
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {ADMIN_CUSTOMER_TEMPLATES.map((tpl) => (
                  <a
                    key={tpl.key}
                    href={buildAdminToCustomerWhatsAppUrl(selectedOrder, tpl.key)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({
                      variant: "light",
                      size: "sm",
                      className: "border border-yaya-wine/10 text-xs",
                    })}
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5 text-yaya-whatsapp" />
                    <span>{tpl.label}</span>
                  </a>
                ))}
              </div>

              {selectedOrder.has_on_demand_items && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-yaya-wine/10 pt-3">
                  <a
                    href={buildAdminToSupplierWhatsAppUrl(selectedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({
                      variant: "primary",
                      size: "sm",
                    })}
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5 text-yaya-whatsapp" />
                    <span>Consultar ítems bajo pedido al proveedor</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `sup-msg-${selectedOrder.id}`,
                        "Mensaje proveedor",
                        buildAdminToSupplierWhatsAppText(selectedOrder)
                      )
                    }
                    className={buttonStyles({ variant: "surface", size: "sm" })}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar texto proveedor</span>
                  </button>
                </div>
              )}
            </div>

            {/* Ítems del pedido + accesos rápidos de proveedor */}
            <div className="mt-4 space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="font-serif text-xl font-medium">
                  Joyas solicitadas
                </h3>
                <span className="font-serif text-2xl font-bold text-yaya-accent">
                  {formatCLP(selectedOrder.total_clp)}
                </span>
              </div>

              {selectedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-yaya-wine/10 bg-yaya-white p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-yaya-surface">
                      <Image
                        src={
                          item.image_url_snapshot || "/mock/aros-chunky-oro.jpg"
                        }
                        alt={item.product_name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-serif text-base font-medium">
                          {item.product_name}
                        </p>
                        <span className="rounded bg-yaya-surface px-1.5 py-0.5 text-[10px] font-bold">
                          {item.product_sku}
                        </span>
                        {item.availability_mode_snapshot === "on_demand" && (
                          <Badge variant="gold">Bajo pedido</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-yaya-muted">
                        {item.quantity} × {formatCLP(item.unit_price_clp)} ·{" "}
                        {item.material}
                        {item.measure_or_fit ? ` · ${item.measure_or_fit}` : ""}
                      </p>
                    </div>
                    <span className="text-sm font-semibold">
                      {formatCLP(item.unit_price_clp * item.quantity)}
                    </span>
                  </div>

                  {(item.supplier_name ||
                    item.supplier_sku ||
                    item.supplier_url ||
                    item.supplier_note) && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-yaya-wine/10 pt-2">
                      {item.supplier_name && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              `oi-prov-${item.id}`,
                              "Proveedor",
                              item.supplier_name!
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-yaya-surface px-2.5 py-0.5 text-[11px]"
                        >
                          <span className="text-yaya-muted">Prov:</span>
                          <span className="font-medium">
                            {item.supplier_name}
                          </span>
                          <Copy className="h-3 w-3 text-yaya-muted" />
                        </button>
                      )}
                      {item.supplier_sku && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              `oi-sku-${item.id}`,
                              "SKU proveedor",
                              item.supplier_sku!
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-yaya-surface px-2.5 py-0.5 text-[11px]"
                        >
                          <span className="text-yaya-muted">SKU Prov:</span>
                          <span className="font-semibold">
                            {item.supplier_sku}
                          </span>
                          <Copy className="h-3 w-3 text-yaya-muted" />
                        </button>
                      )}
                      {item.supplier_url && (
                        <a
                          href={item.supplier_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-yaya-wine px-2.5 py-0.5 text-[11px] font-medium text-yaya-white"
                        >
                          <span>Abrir tienda</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {item.supplier_note && (
                        <span className="text-[11px] italic text-yaya-muted">
                          {item.supplier_note}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Cambio de estado (selector visual custom sin select nativo) */}
            <div className="mt-5 space-y-3 rounded-3xl bg-yaya-surface p-4">
              <h3 className="font-serif text-xl font-medium">
                Actualizar estado
              </h3>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => {
                  const meta = ORDER_STATUS_META[st];
                  const isSelected = nextStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNextStatus(st)}
                      className={`yaya-transition flex items-center gap-1.5 rounded-2xl px-3 py-2 text-left text-xs font-semibold ${
                        isSelected
                          ? meta.badgeClass
                          : "bg-yaya-white text-yaya-wine hover:bg-yaya-white/80"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          isSelected ? "bg-white/90" : meta.dotClass
                        }`}
                      />
                      <span className="truncate">{meta.label}</span>
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Nota opcional (visible en seguimiento)…"
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2.5 text-sm outline-none focus:border-yaya-wine"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={notifyCustomer}
                    onChange={(e) => setNotifyCustomer(e.target.checked)}
                    className="h-4 w-4 accent-yaya-wine"
                  />
                  <span>Notificar al cliente por correo</span>
                </label>

                <button
                  type="button"
                  disabled={savingStatus || nextStatus === selectedOrder.status}
                  onClick={handleSaveStatus}
                  className={buttonStyles({
                    variant: "primary",
                    size: "md",
                    className: "disabled:opacity-50",
                  })}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {savingStatus ? "Guardando…" : "Guardar estado"}
                  </span>
                </button>
              </div>
            </div>

            {/* Notas internas privadas */}
            <div className="mt-4 space-y-2 rounded-3xl border border-yaya-wine/15 bg-yaya-white p-4">
              <label
                htmlFor="admin-order-notes"
                className="block text-xs font-semibold text-yaya-wine"
              >
                Notas internas (solo visible en Admin)
              </label>
              <textarea
                id="admin-order-notes"
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Ej. Pagó 50% por transferencia, retirar el viernes…"
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-bg px-3.5 py-2 text-xs outline-none focus:border-yaya-wine"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={handleSaveAdminNotes}
                  className={buttonStyles({ variant: "surface", size: "sm" })}
                >
                  {savingNotes ? "Guardando…" : "Guardar nota interna"}
                </button>
              </div>
            </div>

            {/* Historial */}
            {selectedOrder.history.length > 0 && (
              <div className="mt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-yaya-muted">
                  Historial de cambios
                </h4>
                <ul className="mt-2 space-y-1.5 text-xs">
                  {selectedOrder.history.map((h) => (
                    <li
                      key={h.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-yaya-surface px-3 py-1.5"
                    >
                      <span>
                        <strong>
                          {ORDER_STATUS_META[h.to_status as OrderStatus]?.label ??
                            h.to_status}
                        </strong>
                        {h.note ? ` · ${h.note}` : ""}
                      </span>
                      <span className="text-[11px] text-yaya-muted">
                        {new Date(h.created_at).toLocaleString("es-CL", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
