"use client";

import { useState } from "react";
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
  /** compact: fila única en tarjeta del catálogo · full: página de detalle. */
  variant?: "compact" | "full";
}

/**
 * Cantidad (− / +) + Agregar al carrito lateral + acceso directo a WhatsApp.
 */
export function ProductActions({
  product,
  whatsappPhone,
  variant = "compact",
}: ProductActionsProps) {
  const [quantity, setQuantity] = useState(1);
  const { addItem } = useCart();
  const toast = useToast();
  const maxQuantity = Math.max(1, product.stock);
  const isFull = variant === "full";

  if (!product.isAvailable) {
    if (!isFull) return null;
    return (
      <a
        href={buildProductWhatsAppUrl(whatsappPhone, product)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles({ variant: "primary", size: "lg", className: "flex-1 py-4" })}
      >
        <WhatsAppIcon className="h-4 w-4" />
        <span>Consultar reposición por WhatsApp</span>
      </a>
    );
  }

  function handleAddToCart() {
    addItem(product, quantity);
    toast.success(`${quantity} × ${product.name} agregado al carrito`);
  }

  if (!isFull) {
    return (
      <div className="flex items-center gap-1.5">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={maxQuantity}
          size="sm"
          label={product.name}
        />
        <button
          type="button"
          onClick={handleAddToCart}
          aria-label={`Agregar ${quantity} × ${product.name} al carrito`}
          title={`Agregar al carrito (${formatCLP(product.priceClp * quantity)})`}
          className={buttonStyles({ variant: "icon", size: "icon-sm" })}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
        </button>
        <a
          href={buildProductWhatsAppUrl(whatsappPhone, product, quantity)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Pedir ${quantity} × ${product.name} por WhatsApp`}
          title="Pedir directo por WhatsApp"
          className={buttonStyles({ variant: "ghost", size: "icon-sm" })}
        >
          <WhatsAppIcon className="h-5 w-5 text-yaya-whatsapp" />
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={maxQuantity}
          label={product.name}
        />

        <button
          type="button"
          onClick={handleAddToCart}
          className={buttonStyles({
            variant: "primary",
            size: "lg",
            className: "flex-1",
          })}
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Agregar al carrito</span>
        </button>

        <a
          href={buildProductWhatsAppUrl(whatsappPhone, product, quantity)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Pedir ${quantity} × ${product.name} directo por WhatsApp`}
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
        {quantity > 1 && (
          <>
            Total:{" "}
            <span className="font-semibold text-yaya-wine">
              {formatCLP(product.priceClp * quantity)}
            </span>
            {" · "}
          </>
        )}
        {product.stock <= 3 ? `Quedan ${product.stock} disponibles` : "Stock disponible"}
      </p>
    </div>
  );
}
