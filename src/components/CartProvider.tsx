"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { AvailabilityMode } from "@/lib/apiTypes";
import { CatalogProduct } from "@/lib/catalog";

export interface CartItem {
  id: number;
  sku: string;
  slug: string;
  name: string;
  material: string;
  measureOrFit: string | null;
  priceClp: number;
  image: string;
  stock: number;
  availabilityMode?: AvailabilityMode;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  totalItems: number;
  totalClp: number;
  whatsappPhone: string;
  setWhatsappPhone: (phone: string) => void;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: CatalogProduct, quantity?: number) => void;
  updateQuantity: (productId: number, nextQuantity: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "yaya_cart_v2";
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState("56912345678");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignora storage corrupto
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignora cuota llena
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((product: CatalogProduct, quantity = 1) => {
    const isOnDemand = product.availabilityMode === "on_demand";
    const maxStock = isOnDemand ? 10 : Math.max(1, product.stock);
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + quantity);
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, stock: maxStock, availabilityMode: product.availabilityMode, quantity: nextQty }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          sku: product.sku,
          slug: product.slug,
          name: product.name,
          material: product.material,
          measureOrFit: product.measureOrFit,
          priceClp: product.priceClp,
          image: product.image,
          stock: maxStock,
          availabilityMode: product.availabilityMode,
          quantity: Math.min(maxStock, Math.max(1, quantity)),
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId: number, nextQuantity: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.id === productId
            ? {
                ...item,
                quantity: Math.min(item.stock, Math.max(0, nextQuantity)),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((productId: number) => {
    setItems((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalClp = useMemo(
    () => items.reduce((sum, item) => sum + item.priceClp * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        totalItems,
        totalClp,
        whatsappPhone,
        setWhatsappPhone,
        openCart,
        closeCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
      <CartDrawer />
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart debe usarse dentro de CartProvider");
  }
  return ctx;
}
