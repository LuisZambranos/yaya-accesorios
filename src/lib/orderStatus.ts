import { OrderStatus } from "@/lib/apiTypes";

export interface OrderStatusMeta {
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  pending: {
    label: "Recibida",
    shortLabel: "Recibidas",
    description: "Tu solicitud fue registrada y está esperando revisión.",
    badgeClass: "bg-emerald-600 text-white shadow-sm",
    dotClass: "bg-emerald-500",
  },
  checking_supplier: {
    label: "Consultando con proveedor",
    shortLabel: "Consultando",
    description: "Estamos confirmando disponibilidad de piezas bajo pedido.",
    badgeClass: "bg-amber-500 text-white shadow-sm",
    dotClass: "bg-amber-500",
  },
  confirmed: {
    label: "Confirmado",
    shortLabel: "Confirmadas",
    description: "Disponibilidad confirmada. Listo para coordinar pago/entrega.",
    badgeClass: "bg-sky-600 text-white shadow-sm",
    dotClass: "bg-sky-500",
  },
  in_preparation: {
    label: "En preparación",
    shortLabel: "En prep.",
    description: "Estamos preparando o trayendo tus joyas.",
    badgeClass: "bg-indigo-600 text-white shadow-sm",
    dotClass: "bg-indigo-500",
  },
  ready: {
    label: "Listo para entrega",
    shortLabel: "Listas",
    description: "Tu pedido está listo para retiro o despacho.",
    badgeClass: "bg-teal-600 text-white shadow-sm",
    dotClass: "bg-teal-500",
  },
  completed: {
    label: "Realizado",
    shortLabel: "Realizadas",
    description: "Pedido entregado y completado.",
    badgeClass: "bg-yaya-wine text-yaya-white shadow-sm",
    dotClass: "bg-yaya-wine",
  },
  cancelled: {
    label: "Cancelado",
    shortLabel: "Canceladas",
    description: "Esta solicitud fue cancelada o no tuvo disponibilidad.",
    badgeClass: "bg-rose-600 text-white shadow-sm",
    dotClass: "bg-rose-500",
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
