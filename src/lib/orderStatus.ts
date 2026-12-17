import { OrderStatus } from "@/lib/apiTypes";

export interface OrderStatusMeta {
  label: string;
  description: string;
  badgeClass: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: {
    label: "Recibida",
    description: "Tu solicitud fue registrada y está esperando revisión.",
    badgeClass: "bg-emerald-600 text-white shadow-sm",
  },
  checking_supplier: {
    label: "Consultando con proveedor",
    description: "Estamos confirmando disponibilidad de piezas bajo pedido.",
    badgeClass: "bg-amber-100 text-amber-900 border border-amber-300/60",
  },
  confirmed: {
    label: "Confirmado",
    description: "Disponibilidad confirmada. Listo para coordinar pago/entrega.",
    badgeClass: "bg-sky-100 text-sky-900 border border-sky-300/60",
  },
  in_preparation: {
    label: "En preparación",
    description: "Estamos preparando o trayendo tus joyas.",
    badgeClass: "bg-indigo-100 text-indigo-900 border border-indigo-300/60",
  },
  ready: {
    label: "Listo para entrega",
    description: "Tu pedido está listo para retiro o despacho.",
    badgeClass: "bg-emerald-100 text-emerald-900 border border-emerald-300/60",
  },
  completed: {
    label: "Realizado",
    description: "Pedido entregado y completado.",
    badgeClass: "bg-yaya-success/20 text-yaya-wine",
  },
  cancelled: {
    label: "Cancelado",
    description: "Esta solicitud fue cancelada o no tuvo disponibilidad.",
    badgeClass: "bg-yaya-accent/15 text-yaya-accent",
  },
};

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  "pending",
  "checking_supplier",
  "confirmed",
  "in_preparation",
  "ready",
  "completed",
];
