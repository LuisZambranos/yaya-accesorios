"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Copy, Sparkles, UserPlus } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/Toast";
import { ApiError, apiFetchJson } from "@/lib/apiClient";
import { ApiOrder, ApiStoreSettings } from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";
import { ORDER_STATUS_META, ORDER_TIMELINE_STEPS } from "@/lib/orderStatus";
import { buildCustomerOrderWhatsAppUrl } from "@/lib/whatsappTemplates";

function OrderTrackingContent() {
  const params = useParams<{ orderCode: string }>();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const orderCode = decodeURIComponent(params.orderCode ?? "");
  const token = searchParams.get("token");

  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [whatsappPhone, setWhatsappPhone] = useState("56912345678");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const query = token ? `?token=${encodeURIComponent(token)}` : "";
        const [orderData, settingsData] = await Promise.all([
          apiFetchJson<ApiOrder>(
            `/api/v1/orders/track/${encodeURIComponent(orderCode)}${query}`,
            { cache: "no-store" },
            { errorFallback: "No pudimos encontrar esta solicitud" }
          ),
          fetch("/api/v1/settings", { cache: "no-store" })
            .then((r) => (r.ok ? (r.json() as Promise<ApiStoreSettings>) : null))
            .catch(() => null),
        ]);

        if (!active) return;
        setOrder(orderData);
        if (settingsData?.whatsapp_phone) {
          setWhatsappPhone(settingsData.whatsapp_phone);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError) {
          setError(err.detail);
        } else {
          setError("Error de conexión al consultar la solicitud");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    if (orderCode) {
      load();
    }
    return () => {
      active = false;
    };
  }, [orderCode, token]);

  async function handleCopyCode() {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.order_code);
      setCopied(true);
      toast.success(`Código ${order.order_code} copiado`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("No se pudo copiar");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-yaya-bg px-4 text-sm text-yaya-muted">
        Cargando detalle de tu solicitud…
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-yaya-bg px-4 text-center text-yaya-wine">
        <div className="max-w-md rounded-4xl bg-yaya-surface p-7">
          <h1 className="font-serif text-2xl font-medium">
            No pudimos mostrar esta solicitud
          </h1>
          <p className="mt-2 text-xs text-yaya-muted">
            {error ?? "Verifica el enlace o inicia sesión con tu cuenta."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/"
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              Volver a la tienda
            </Link>
            <Link
              href="/login"
              className={buttonStyles({ variant: "surface", size: "md" })}
            >
              Iniciar sesión
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const statusMeta =
    ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending;
  const whatsappUrl = buildCustomerOrderWhatsAppUrl(whatsappPhone, order);
  const currentStepIdx = ORDER_TIMELINE_STEPS.indexOf(order.status);

  return (
    <main className="min-h-screen bg-yaya-bg px-4 py-4 text-yaya-wine md:px-6 md:py-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="yaya-transition inline-flex items-center gap-1.5 text-xs font-medium text-yaya-muted hover:text-yaya-wine"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver a la tienda</span>
          </Link>

          <Link
            href="/#catalogo"
            className="text-xs font-medium text-yaya-muted underline-offset-4 hover:text-yaya-wine hover:underline"
          >
            Seguir viendo joyas
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
          {/* Columna izquierda: Estado, pasos numerados y WhatsApp */}
          <div className="space-y-4">
            <section className="rounded-4xl bg-yaya-surface p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-yaya-gold">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Solicitud registrada</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <h1 className="font-serif text-3xl font-semibold leading-none">
                      {order.order_code}
                    </h1>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 rounded-full bg-yaya-white px-2.5 py-1 text-[11px] font-medium text-yaya-wine transition-colors hover:bg-yaya-wine hover:text-yaya-white"
                    >
                      {copied ? (
                        <Check className="h-3 w-3 text-yaya-success" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copied ? "Copiado" : "Copiar ID"}</span>
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-yaya-muted">
                    {new Date(order.created_at).toLocaleString("es-CL", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <p className="mt-2.5 text-xs text-yaya-wine/90">
                {statusMeta.description}
              </p>

              {/* Pasos numerados (1 al 6) para lectura clara en móvil y desktop */}
              {order.status !== "cancelled" && (
                <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ORDER_TIMELINE_STEPS.map((step, idx) => {
                    const meta = ORDER_STATUS_META[step];
                    const isCurrent = currentStepIdx === idx;
                    const isCompleted =
                      currentStepIdx > idx ||
                      (order.status === "completed" && idx === currentStepIdx);
                    const reached = isCurrent || isCompleted;

                    return (
                      <li
                        key={step}
                        className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-[11px] font-medium ${
                          reached
                            ? "bg-yaya-wine text-yaya-white"
                            : "bg-yaya-white text-yaya-muted"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            isCompleted
                              ? "bg-yaya-gold text-yaya-wine"
                              : isCurrent
                                ? "bg-yaya-white text-yaya-wine"
                                : "bg-yaya-surface text-yaya-muted"
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <span className="leading-tight">{meta.label}</span>
                      </li>
                    );
                  })}
                </ol>
              )}

              {/* Botón principal de WhatsApp con plantilla + volver a la tienda */}
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({
                    variant: "primary",
                    size: "lg",
                    className: "flex-1 py-3.5",
                  })}
                >
                  <WhatsAppIcon className="h-5 w-5 text-yaya-whatsapp" />
                  <span>Enviar / preguntar por WhatsApp</span>
                </a>

                <Link
                  href="/#catalogo"
                  className={buttonStyles({
                    variant: "light",
                    size: "lg",
                  })}
                >
                  Volver a la tienda
                </Link>
              </div>
            </section>

            {/* Invitación compacta a crear cuenta si fue anónimo */}
            {!user && (
              <section className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-yaya-wine/15 bg-yaya-white p-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-serif text-lg font-medium">
                    ¿Quieres guardar tus solicitudes?
                  </h3>
                  <p className="mt-0.5 text-xs text-yaya-muted">
                    Crea tu cuenta con{" "}
                    <strong className="break-all text-yaya-wine">
                      {order.customer_email}
                    </strong>{" "}
                    para vincular este pedido a tu historial.
                  </p>
                </div>
                <Link
                  href="/login?mode=register"
                  className={buttonStyles({
                    variant: "surface",
                    size: "sm",
                    className: "shrink-0",
                  })}
                >
                  <UserPlus className="h-3.5 w-3.5 text-yaya-accent" />
                  <span>Crear cuenta</span>
                </Link>
              </section>
            )}
          </div>

          {/* Columna derecha: Detalle de productos, datos del cliente y total */}
          <section className="rounded-4xl bg-yaya-surface p-5 md:p-6">
            <h2 className="font-serif text-xl font-medium">
              Detalle de tu solicitud
            </h2>

            <ul className="mt-3 max-h-60 space-y-2.5 overflow-y-auto pr-1">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl bg-yaya-white p-2.5"
                >
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-yaya-surface">
                    <Image
                      src={
                        item.image_url_snapshot || "/mock/aros-chunky-oro.jpg"
                      }
                      alt={item.product_name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-base font-medium">
                      {item.product_name}
                    </p>
                    <p className="text-[11px] text-yaya-muted">
                      {item.product_sku} · {item.material}
                      {item.measure_or_fit ? ` · ${item.measure_or_fit}` : ""}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium">
                        {item.quantity} × {formatCLP(item.unit_price_clp)}
                      </span>
                      {item.availability_mode_snapshot === "on_demand" && (
                        <span className="rounded-full bg-yaya-gold/15 px-2 py-0.5 text-[10px] font-semibold text-yaya-wine">
                          Bajo pedido
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-semibold">
                    {formatCLP(item.unit_price_clp * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Datos de contacto ordenados por fila */}
            <dl className="mt-4 space-y-1.5 border-t border-yaya-wine/10 pt-3.5 text-xs">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:gap-2">
                <dt className="font-semibold text-yaya-wine">Cliente</dt>
                <dd className="text-yaya-muted sm:text-right">
                  {order.customer_name}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:gap-2">
                <dt className="font-semibold text-yaya-wine">WhatsApp</dt>
                <dd className="text-yaya-muted sm:text-right">
                  {order.customer_phone}
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:gap-2">
                <dt className="font-semibold text-yaya-wine">Correo</dt>
                <dd className="break-all text-yaya-muted sm:text-right">
                  {order.customer_email}
                </dd>
              </div>
              {order.customer_notes && (
                <div className="pt-1">
                  <dt className="font-semibold text-yaya-wine">Notas</dt>
                  <dd className="mt-0.5 rounded-xl bg-yaya-white px-3 py-2 text-yaya-muted">
                    {order.customer_notes}
                  </dd>
                </div>
              )}
            </dl>

            {/* Total alineado limpiamente */}
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-yaya-white px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-yaya-muted">
                Total estimado
              </span>
              <span className="font-serif text-2xl font-semibold text-yaya-wine">
                {formatCLP(order.total_clp)}
              </span>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-yaya-bg text-sm text-yaya-muted">
          Cargando solicitud…
        </div>
      }
    >
      <OrderTrackingContent />
    </Suspense>
  );
}
