"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { useToast } from "@/components/ui/Toast";
import { buildProductWhatsAppUrl, CatalogProduct } from "@/lib/catalog";
import { formatCLP } from "@/lib/format";

interface ProductActionsProps {
  product: CatalogProduct;
  whatsappPhone: string;
  /** compact: botón ancho completo en tarjeta · full: página de detalle. */
  variant?: "compact" | "full";
}

/**
 * Botón horizontal "Agregar al carrito" que al presionarse transiciona a
 * controles (− cantidad +) sincronizados directamente con el carrito.
 */
export function ProductActions({
  product,
  whatsappPhone,
  variant = "compact",
}: ProductActionsProps) {
  const { items, addItem, updateQuantity } = useCart();
  const toast = useToast();
  const isOnDemand = product.availabilityMode === "on_demand";
  const isOutOfStock =
    !product.isAvailable || product.availabilityMode === "out_of_stock";
  const maxQuantity = isOnDemand ? 10 : Math.max(1, product.stock);
  const isFull = variant === "full";

  const cartItem = items.find((item) => item.id === product.id);
  const cartQuantity = cartItem?.quantity ?? 0;

  if (isOutOfStock) {
    return (
      <a
        href={buildProductWhatsAppUrl(whatsappPhone, product)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles({
          variant: isFull ? "primary" : "surface",
          size: isFull ? "lg" : "sm",
          className: isFull ? "w-full py-4" : "w-full",
        })}
      >
        <WhatsAppIcon className="h-4 w-4 text-yaya-whatsapp" />
        <span>Consultar disponibilidad</span>
      </a>
    );
  }

  function handleAddFirst() {
    addItem(product, 1);
    toast.success(`${product.name} agregado al carrito`);
  }

  function handleStep(next: number) {
    updateQuantity(product.id, next);
    if (next === 0) {
      toast.info(`${product.name} quitado del carrito`);
    }
  }

  if (!isFull) {
    return cartQuantity === 0 ? (
      <button
        key="add"
        type="button"
        onClick={handleAddFirst}
        className={buttonStyles({
          variant: "primary",
          size: "sm",
          className: "yaya-filter-enter w-full py-2",
        })}
      >
        <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
        <span>
          Agregar<span className="hidden sm:inline"> al carrito</span>
        </span>
      </button>
    ) : (
      <div key="stepper" className="yaya-filter-enter w-full">
        <QuantityStepper
          value={cartQuantity}
          onChange={handleStep}
          min={0}
          max={maxQuantity}
          size="sm"
          label={product.name}
          className="w-full justify-between border border-yaya-wine/15"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {cartQuantity === 0 ? (
          <button
            key="add-full"
            type="button"
            onClick={handleAddFirst}
            className={buttonStyles({
              variant: "primary",
              size: "lg",
              className: "yaya-filter-enter flex-1",
            })}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Agregar al carrito</span>
          </button>
        ) : (
          <div key="stepper-full" className="yaya-filter-enter flex-1">
            <QuantityStepper
              value={cartQuantity}
              onChange={handleStep}
              min={0}
              max={maxQuantity}
              label={product.name}
              className="w-full justify-between border border-yaya-wine/15 py-1.5"
            />
          </div>
        )}

        <a
          href={buildProductWhatsAppUrl(
            whatsappPhone,
            product,
            Math.max(1, cartQuantity),
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Pedir ${product.name} directo por WhatsApp`}
          className={buttonStyles({
            variant: "surface",
            size: "lg",
          })}
        >
          <WhatsAppIcon className="h-4 w-4 text-yaya-whatsapp" />
          <span>WhatsApp directo</span>
        </a>
      </div>

      <p className="text-xs text-yaya-muted">
        {cartQuantity > 0 && (
          <>
            En carrito:{" "}
            <span className="font-semibold text-yaya-wine">
              {cartQuantity} × {formatCLP(product.priceClp)} (
              {formatCLP(product.priceClp * cartQuantity)})
            </span>
            {" · "}
          </>
        )}
        {isOnDemand
          ? "Bajo pedido · sujeto a confirmación con proveedor"
          : product.stock <= 3
            ? `Quedan ${product.stock} disponibles`
            : "Stock disponible"}
      </p>
    </div>
  );
}
