import { ApiOrder } from "@/lib/apiTypes";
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
};

/**
 * Construye enlace de WhatsApp (`api.whatsapp.com/send` para preservar emojis UTF-8)
 * con formato legible (negritas, emojis e ítems separados) extrayendo ID,
 * datos de contacto, productos y total.
 */
export function buildCustomerOrderWhatsAppUrl(
  storePhone: string,
  order: ApiOrder
): string {
  const cleanPhone = storePhone.replace(/\D+/g, "") || "56912345678";

  const itemBlocks = order.items.map((item, idx) => {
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
  });

  const lines = [
    `${EMOJI.sparkles} *Hola Accesorios Yaya!*`,
    `Realicé la solicitud *${order.order_code}* en la web:`,
    "",
    `${EMOJI.user} *Cliente:* ${order.customer_name}`,
    `${EMOJI.phone} *Teléfono:* ${order.customer_phone}`,
    `${EMOJI.email} *Correo:* ${order.customer_email}`,
    "",
    `${EMOJI.gem} *Detalle de joyas:*`,
    itemBlocks.join("\n\n"),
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
