"use client";

import { useState } from "react";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { buildWhatsAppUrl, MockProduct } from "@/data/mockProducts";
import { formatCLP } from "@/lib/format";

interface ProductActionsProps {
  product: MockProduct;
  /** compact: fila única en tarjeta del catálogo · full: página de detalle. */
  variant?: "compact" | "full";
}

/**
 * Cantidad (− / +) + botón de pedido por WhatsApp. La cantidad viaja en el mensaje.
 * Reutilizable en tarjetas (modo compacto) y en la página de detalle (modo completo).
 */
export function ProductActions({ product, variant = "compact" }: ProductActionsProps) {
  const [quantity, setQuantity] = useState(1);
  const maxQuantity = Math.max(1, product.stock);
  const isFull = variant === "full";

  if (!product.isAvailable) {
    if (!isFull) return null;
    return (
      <a
        href={buildWhatsAppUrl(product)}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles({ variant: "primary", size: "lg", className: "flex-1 py-4" })}
      >
        <WhatsAppIcon className="h-4 w-4" />
        <span>Consultar reposición por WhatsApp</span>
      </a>
    );
  }

  if (!isFull) {
    const label = `Pedir ${quantity} × ${product.name} por WhatsApp`;
    return (
      <div className="flex items-center gap-1.5">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={maxQuantity}
          size="sm"
          label={product.name}
        />
        <a
          href={buildWhatsAppUrl(product, quantity)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
          title={
            quantity > 1
              ? `${label} (${formatCLP(product.priceClp * quantity)})`
              : label
          }
          className={buttonStyles({ variant: "ghost", size: "icon-sm" })}
        >
          <WhatsAppIcon className="h-5 w-5 text-yaya-whatsapp" />
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={maxQuantity}
          label={product.name}
        />

        <a
          href={buildWhatsAppUrl(product, quantity)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Pedir ${quantity} × ${product.name} por WhatsApp`}
          className={buttonStyles({
            variant: "primary",
            size: "lg",
            className: "flex-1",
          })}
        >
          <WhatsAppIcon className="h-4 w-4" />
          <span>Pedir por WhatsApp</span>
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
