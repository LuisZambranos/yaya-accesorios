"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { formatCLP } from "@/lib/format";

function buildCartWhatsAppUrl(
  phone: string,
  items: ReturnType<typeof useCart>["items"],
  totalClp: number
): string {
  const cleanPhone = phone.replace(/\D+/g, "") || "56912345678";
  const lines = items.map((item) => {
    const spec = item.measureOrFit
      ? `${item.material}, ${item.measureOrFit}`
      : item.material;
    const skuTag = item.sku ? ` [${item.sku}]` : "";
    const onDemandTag = item.availabilityMode === "on_demand" ? " [Bajo pedido]" : "";
    return `• ${item.quantity} × ${item.name}${skuTag}${onDemandTag} (${spec}) — ${formatCLP(
      item.priceClp * item.quantity
    )}`;
  });

  const message = [
    "Hola! Quiero cotizar / pedir estas joyas de Accesorios Yaya:",
    "",
    ...lines,
    "",
    `Total estimado: ${formatCLP(totalClp)}`,
    "¿Me confirmas disponibilidad?",
  ].join("\n");

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function CartDrawer() {
  const {
    items,
    isOpen,
    totalItems,
    totalClp,
    whatsappPhone,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  if (!isOpen) return null;

  const whatsappUrl = buildCartWhatsAppUrl(whatsappPhone, items, totalClp);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tu selección de joyas"
      className="fixed inset-0 z-50 flex justify-end"
    >
      {/* Backdrop */}
      <div
        onClick={closeCart}
        aria-hidden="true"
        className="fixed inset-0 bg-yaya-wine/35 backdrop-blur-sm transition-opacity"
      />

      {/* Panel lateral */}
      <aside className="yaya-filter-enter relative z-10 flex h-full w-full max-w-md flex-col bg-yaya-bg text-yaya-wine shadow-2xl">
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-yaya-wine/10 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-yaya-accent" />
            <div>
              <h2 className="font-serif text-2xl font-medium leading-none">
                Tu selección
              </h2>
              <p className="mt-1 text-xs text-yaya-muted">
                {totalItems === 0
                  ? "Aún no agregas joyas"
                  : `${totalItems} ${totalItems === 1 ? "pieza" : "piezas"} listas para cotizar`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCart}
            aria-label="Cerrar carrito"
            className={buttonStyles({ variant: "surface", size: "icon-sm" })}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lista de items */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-yaya-surface text-yaya-muted">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="mt-4 font-serif text-2xl text-yaya-wine">
                Tu carrito está vacío
              </p>
              <p className="mt-1 max-w-xs text-xs text-yaya-muted">
                Agrega una o varias joyas para enviar tu cotización ordenada por
                WhatsApp en un solo mensaje.
              </p>
              <button
                type="button"
                onClick={closeCart}
                className={buttonStyles({
                  variant: "primary",
                  size: "md",
                  className: "mt-6",
                })}
              >
                Seguir explorando
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3.5 rounded-3xl bg-yaya-surface p-3"
                >
                  <Link
                    href={`/producto/${item.slug}`}
                    onClick={closeCart}
                    className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-yaya-white"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/producto/${item.slug}`}
                      onClick={closeCart}
                      className="block truncate font-serif text-lg font-medium hover:text-yaya-accent"
                    >
                      {item.name}
                    </Link>
                    <p className="text-[11px] text-yaya-muted">
                      {item.sku ? `${item.sku} · ` : ""}
                      {item.material} · {formatCLP(item.priceClp)} c/u
                    </p>
                    {item.availabilityMode === "on_demand" && (
                      <span className="mt-1 inline-block rounded-full bg-yaya-gold/15 px-2 py-0.5 text-[10px] font-semibold text-yaya-wine">
                        Bajo pedido (confirmación con proveedor)
                      </span>
                    )}

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <QuantityStepper
                        value={item.quantity}
                        onChange={(next) => updateQuantity(item.id, next)}
                        min={1}
                        max={item.stock}
                        size="sm"
                        label={item.name}
                      />

                      <span className="text-sm font-semibold text-yaya-wine">
                        {formatCLP(item.priceClp * item.quantity)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Quitar ${item.name}`}
                    className="self-start rounded-full p-1.5 text-yaya-muted transition-colors hover:bg-yaya-white hover:text-yaya-accent"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer con Total y WhatsApp */}
        {items.length > 0 && (
          <div className="border-t border-yaya-wine/10 bg-yaya-surface/60 px-6 py-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-yaya-muted">
                Total estimado
              </span>
              <span className="font-serif text-3xl font-semibold text-yaya-wine">
                {formatCLP(totalClp)}
              </span>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className={buttonStyles({
                variant: "primary",
                size: "lg",
                className: "mt-4 w-full py-4",
              })}
            >
              <span>Finalizar solicitud en la web</span>
            </Link>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({
                variant: "surface",
                size: "md",
                className: "mt-2.5 w-full",
              })}
            >
              <WhatsAppIcon className="h-4 w-4 text-yaya-whatsapp" />
              <span>Solo consultar por WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={clearCart}
              className="mt-3 w-full text-center text-xs text-yaya-muted underline-offset-4 hover:text-yaya-wine hover:underline"
            >
              Vaciar selección
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
