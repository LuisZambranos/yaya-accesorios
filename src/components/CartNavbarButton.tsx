"use client";

import { useEffect } from "react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/CartProvider";

interface CartNavbarButtonProps {
  whatsappPhone: string;
}

/**
 * Botón del carrito en el Navbar; también sincroniza el WhatsApp configurado en BD.
 */
export function CartNavbarButton({ whatsappPhone }: CartNavbarButtonProps) {
  const { totalItems, openCart, setWhatsappPhone } = useCart();

  useEffect(() => {
    if (whatsappPhone) {
      setWhatsappPhone(whatsappPhone);
    }
  }, [whatsappPhone, setWhatsappPhone]);

  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Abrir carrito (${totalItems} productos)`}
      className="yaya-transition relative flex h-9 w-9 items-center justify-center rounded-full bg-yaya-white/15 text-yaya-white hover:bg-yaya-white/25"
    >
      <ShoppingBag className="h-4 w-4" />
      {totalItems > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-yaya-accent px-1 text-[10px] font-bold text-yaya-white">
          {totalItems}
        </span>
      )}
    </button>
  );
}
