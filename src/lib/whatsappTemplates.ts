import { ApiAdminOrder, ApiOrder } from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";

const EMOJI = {
  sparkles: "\u{2728}",
  user: "\u{1F464}",
  phone: "\u{1F4F1}",
  email: "\u{1F4E7}",
  gem: "\u{1F48E}",
  hourglass: "\u{23F3}",
  money: "\u{1F4B0}",
  memo: "\u{1F4DD}",
  pray: "\u{1F64F}",
  check: "\u{2705}",
  package: "\u{1F4E6}",
  search: "\u{1F50D}",
};

export type AdminWhatsAppTemplateKey =
  | "received"
  | "checking"
  | "confirmed"
  | "ready"
  | "unavailable";

export const ADMIN_CUSTOMER_TEMPLATES: {
  key: AdminWhatsAppTemplateKey;
  label: string;
}[] = [
  { key: "received", label: "Saludo / Recibida" },
  { key: "checking", label: "Consultando proveedor" },
  { key: "confirmed", label: "Confirmado + pago" },
  { key: "ready", label: "Listo para entrega" },
  { key: "unavailable", label: "Sin disponibilidad" },
];

function formatOrderItemsSummary(order: ApiOrder | ApiAdminOrder): string {
  return order.items
    .map((item, idx) => {
      const onDemandTag =
        item.availability_mode_snapshot === "on_demand"
          ? ` ${EMOJI.hourglass} _Bajo pedido_`
          : "";
      const spec = item.measure_or_fit
        ? `${item.material} · ${item.measure_or_fit}`
        : item.material;
      const subtotal = formatCLP(item.unit_price_clp * item.quantity);
      return [
        `${idx + 1}. *${item.product_name}* (\`${item.product_sku}\`)${onDemandTag}`,
        `   • ${item.quantity} × ${formatCLP(item.unit_price_clp)} — *${subtotal}*`,
        `   • _${spec}_`,
      ].join("\n");
    })
    .join("\n\n");
}

/**
 * Enlace de WhatsApp del cliente hacia la tienda con su solicitud completa.
 */
export function buildCustomerOrderWhatsAppUrl(
  storePhone: string,
  order: ApiOrder
): string {
  const cleanPhone = storePhone.replace(/\D+/g, "") || "56912345678";
  const lines = [
    `${EMOJI.sparkles} *Hola Accesorios Yaya!*`,
    `Realicé la solicitud *${order.order_code}* en la web:`,
    "",
    `${EMOJI.user} *Cliente:* ${order.customer_name}`,
    `${EMOJI.phone} *Teléfono:* ${order.customer_phone}`,
    `${EMOJI.email} *Correo:* ${order.customer_email}`,
    "",
    `${EMOJI.gem} *Detalle de joyas:*`,
    formatOrderItemsSummary(order),
    "",
    `${EMOJI.money} *Total estimado:* *${formatCLP(order.total_clp)}*`,
  ];

  if (order.customer_notes) {
    lines.push(`${EMOJI.memo} *Notas:* ${order.customer_notes}`);
  }

  lines.push("", `¿Me confirmas disponibilidad y los siguientes pasos? ${EMOJI.pray}`);

  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
    lines.join("\n")
  )}`;
}

/**
 * Enlace de WhatsApp desde el Panel Admin hacia el cliente usando una plantilla.
 */
export function buildAdminToCustomerWhatsAppUrl(
  order: ApiAdminOrder,
  templateKey: AdminWhatsAppTemplateKey
): string {
  const cleanPhone = order.customer_phone.replace(/\D+/g, "");
  const firstName = order.customer_name.trim().split(/\s+/)[0] || order.customer_name;
  const itemsBlock = formatOrderItemsSummary(order);
  const totalStr = formatCLP(order.total_clp);

  let body: string[];

  switch (templateKey) {
    case "received":
      body = [
        `${EMOJI.sparkles} *Hola ${firstName}!* Te escribimos de *Accesorios Yaya*.`,
        `Recibimos tu solicitud *${order.order_code}* correctamente:`,
        "",
        itemsBlock,
        "",
        `${EMOJI.money} *Total estimado:* *${totalStr}*`,
        "En breve revisamos todo y te confirmamos.",
      ];
      break;
    case "checking":
      body = [
        `${EMOJI.hourglass} *Hola ${firstName}!* Te escribimos de *Accesorios Yaya* por tu solicitud *${order.order_code}*.`,
        "",
        "Estamos consultando con nuestro proveedor la disponibilidad de tus piezas bajo pedido. Apenas nos confirmen te avisamos por aquí mismo.",
      ];
      break;
    case "confirmed":
      body = [
        `${EMOJI.check} *Buenas noticias ${firstName}!*`,
        `Confirmamos disponibilidad de tu solicitud *${order.order_code}*:`,
        "",
        itemsBlock,
        "",
        `${EMOJI.money} *Total a pagar:* *${totalStr}*`,
        "¿Coordinamos el pago y la entrega?",
      ];
      break;
    case "ready":
      body = [
        `${EMOJI.package} *Hola ${firstName}!* Tu pedido *${order.order_code}* de *Accesorios Yaya* ya está *listo para entrega / despacho*.`,
        "",
        "Cuéntanos cómo prefieres coordinar la entrega.",
      ];
      break;
    case "unavailable":
      body = [
        `Hola ${firstName}, te escribimos de *Accesorios Yaya* por tu solicitud *${order.order_code}*.`,
        "",
        "Lamentablemente una de las piezas consultadas se agotó con el proveedor. ¿Te gustaría que te enviemos opciones similares disponibles?",
      ];
      break;
  }

  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
    body.join("\n")
  )}`;
}

/**
 * Construye mensaje de consulta al proveedor extrayendo solo los ítems "Bajo pedido".
 */
export function buildAdminToSupplierWhatsAppText(order: ApiAdminOrder): string {
  const onDemandItems = order.items.filter(
    (item) => item.availability_mode_snapshot === "on_demand"
  );
  const targetItems = onDemandItems.length > 0 ? onDemandItems : order.items;

  const lines = [
    `${EMOJI.search} *Consulta de stock — Solicitud ${order.order_code}*`,
    "",
    ...targetItems.map((item, idx) => {
      const code = item.supplier_sku
        ? `Cód. Prov: \`${item.supplier_sku}\``
        : `SKU: \`${item.product_sku}\``;
      const spec = item.measure_or_fit
        ? `${item.material} · ${item.measure_or_fit}`
        : item.material;
      return `${idx + 1}. *${item.quantity} × ${item.product_name}* (${code})\n   • _${spec}_`;
    }),
    "",
    "¿Tienen disponibilidad para entrega?",
  ];

  return lines.join("\n");
}

export function buildAdminToSupplierWhatsAppUrl(order: ApiAdminOrder): string {
  const text = buildAdminToSupplierWhatsAppText(order);
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}
