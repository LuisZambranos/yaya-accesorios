"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShoppingBag, Sparkles } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { buttonStyles } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiError, apiFetchJson } from "@/lib/apiClient";
import { ApiOrder } from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";
import { normalizePhoneCL } from "@/lib/phone";

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, totalItems, totalClp, clearCart } = useCart();
  const toast = useToast();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Prellenar datos si el cliente ya tiene sesión iniciada
  useEffect(() => {
    if (!user) return;
    setCustomerName((curr) => curr || user.full_name || "");
    setCustomerPhone((curr) => curr || user.phone || "");
    setCustomerEmail((curr) => curr || user.email || "");
  }, [user]);

  const hasOnDemand = items.some((i) => i.availabilityMode === "on_demand");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Tu carrito está vacío.");
      return;
    }

    const phoneCheck = normalizePhoneCL(customerPhone);
    if (!phoneCheck.normalized) {
      setError(phoneCheck.error ?? "Número de teléfono inválido");
      return;
    }
    setCustomerPhone(phoneCheck.normalized);

    setSubmitting(true);
    try {
      const order = await apiFetchJson<ApiOrder>(
        "/api/v1/orders",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer_name: customerName.trim(),
            customer_email: customerEmail.trim().toLowerCase(),
            customer_phone: phoneCheck.normalized,
            customer_notes: customerNotes.trim() || null,
            items: items.map((item) => ({
              product_id: item.id,
              quantity: item.quantity,
            })),
          }),
        },
        { errorFallback: "No se pudo registrar tu solicitud" }
      );

      clearCart();
      toast.success(`Solicitud ${order.order_code} registrada con éxito`);
      router.replace(
        `/pedido/${order.order_code}?token=${encodeURIComponent(order.tracking_token)}`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Error de conexión con el servidor");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-yaya-bg px-4 py-4 text-yaya-wine md:px-6 md:py-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <Link
              href="/"
              className="yaya-transition inline-flex items-center gap-1.5 text-xs font-medium text-yaya-muted hover:text-yaya-wine"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Volver a la vitrina</span>
            </Link>
            <div className="mt-1 flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-yaya-gold" />
              <h1 className="font-serif text-2xl font-medium md:text-3xl">
                Confirma tu solicitud
              </h1>
            </div>
          </div>

          {!user && (
            <Link
              href="/login?next=/checkout"
              className="rounded-full bg-yaya-surface px-3.5 py-1.5 text-xs font-medium text-yaya-accent transition-colors hover:bg-yaya-wine hover:text-yaya-white"
            >
              ¿Ya tienes cuenta? Inicia sesión
            </Link>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-4xl bg-yaya-surface px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yaya-white text-yaya-muted">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <h2 className="mt-3 font-serif text-2xl">Tu carrito está vacío</h2>
            <p className="mt-1 text-xs text-yaya-muted">
              Agrega una o varias joyas antes de enviar tu solicitud.
            </p>
            <Link
              href="/#catalogo"
              className={buttonStyles({
                variant: "primary",
                size: "md",
                className: "mt-5",
              })}
            >
              Explorar joyas
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            {/* Formulario compacto de datos obligatorios */}
            <form
              id="checkout-form"
              onSubmit={handleSubmit}
              className="space-y-3 rounded-4xl bg-yaya-surface p-5 md:p-6"
            >
              <h2 className="font-serif text-xl font-medium">
                Tus datos de contacto
              </h2>

              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1 block text-xs font-medium"
                >
                  Nombre completo *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="María González"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2.5 text-sm outline-none focus:border-yaya-wine"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="mb-1 block text-xs font-medium"
                  >
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    minLength={7}
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    onBlur={() => {
                      const check = normalizePhoneCL(customerPhone);
                      if (check.normalized) {
                        setCustomerPhone(check.normalized);
                      }
                    }}
                    placeholder="9 1234 5678"
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2.5 text-sm outline-none focus:border-yaya-wine"
                  />
                  <p className="mt-0.5 text-[11px] text-yaya-muted">
                    Agregamos +56 automáticamente.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="mb-1 block text-xs font-medium"
                  >
                    Correo electrónico *
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="tu@correo.cl"
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2.5 text-sm outline-none focus:border-yaya-wine"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="mb-1 block text-xs font-medium"
                >
                  Comentarios o dudas (opcional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  maxLength={1000}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Ej. Preferencia de entrega, consulta de talla o regalo…"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2 text-sm outline-none focus:border-yaya-wine"
                />
              </div>

              {hasOnDemand && (
                <div className="rounded-2xl border border-yaya-gold/40 bg-yaya-gold/10 px-3.5 py-2.5 text-[11px] leading-snug text-yaya-wine">
                  Incluye piezas <strong>Bajo pedido</strong>: confirmaremos
                  disponibilidad con proveedor y te avisaremos por WhatsApp y
                  correo.
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl bg-yaya-accent/10 px-3.5 py-2 text-xs font-medium text-yaya-accent"
                >
                  {error}
                </p>
              )}
            </form>

            {/* Resumen + Botón principal siempre visible en primera vista */}
            <aside className="rounded-4xl bg-yaya-surface p-5 md:p-6 lg:sticky lg:top-6">
              <div className="flex items-baseline justify-between">
                <h2 className="font-serif text-xl font-medium">
                  Resumen ({totalItems} {totalItems === 1 ? "pieza" : "piezas"})
                </h2>
                <span className="font-serif text-2xl font-semibold">
                  {formatCLP(totalClp)}
                </span>
              </div>

              <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-2xl bg-yaya-white p-2"
                  >
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-yaya-surface">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif text-sm font-medium">
                        {item.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-yaya-muted">
                        <span>
                          {item.quantity} × {formatCLP(item.priceClp)} ·{" "}
                          {item.sku}
                        </span>
                        {item.availabilityMode === "on_demand" && (
                          <span className="rounded-full bg-yaya-gold/15 px-1.5 py-0.5 text-[10px] font-semibold text-yaya-wine">
                            Bajo pedido
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-xs font-semibold">
                      {formatCLP(item.priceClp * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 border-t border-yaya-wine/10 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-yaya-muted">
                    Total estimado
                  </span>
                  <span className="font-serif text-2xl font-semibold">
                    {formatCLP(totalClp)}
                  </span>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className={buttonStyles({
                    variant: "primary",
                    size: "lg",
                    className: "w-full py-3.5 disabled:opacity-60",
                  })}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {submitting ? "Enviando solicitud…" : "Enviar solicitud"}
                  </span>
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
