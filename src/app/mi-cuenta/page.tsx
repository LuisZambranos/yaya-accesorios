"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Save,
  Store,
  User as UserIcon,
  X,
} from "lucide-react";
import { AdminPushSync } from "@/components/admin/AdminPushSync";
import { PushNotificationsCard } from "@/components/admin/PushNotificationsCard";
import { useAuth } from "@/components/AuthProvider";
import { buttonStyles } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/Toast";
import { ApiError, apiFetchJson } from "@/lib/apiClient";
import { ApiOrder, ApiStoreSettings, ApiUser } from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/orderStatus";
import { normalizePhoneCL } from "@/lib/phone";
import { buildCustomerOrderWhatsAppUrl } from "@/lib/whatsappTemplates";

type AccountTab = "active" | "history" | "profile";

export default function CustomerAccountPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, setUser, logout } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<AccountTab>("active");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [whatsappPhone, setWhatsappPhone] = useState("56912345678");
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [copiedOrderCode, setCopiedOrderCode] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAccountData = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const [ordersData, settingsData] = await Promise.all([
        apiFetchJson<ApiOrder[]>("/api/v1/orders/my", { cache: "no-store" }),
        fetch("/api/v1/settings", { cache: "no-store" })
          .then((r) => (r.ok ? (r.json() as Promise<ApiStoreSettings>) : null))
          .catch(() => null),
      ]);
      setOrders(ordersData);
      if (settingsData?.whatsapp_phone) {
        setWhatsappPhone(settingsData.whatsapp_phone);
      }
    } catch {
      toast.error("No pudimos cargar tus solicitudes");
    } finally {
      setLoadingOrders(false);
    }
  }, [toast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/mi-cuenta");
      return;
    }
    setFullName(user.full_name ?? "");
    setPhone(user.phone ?? "");
    loadAccountData();
  }, [authLoading, user, router, loadAccountData]);

  const { activeOrders, pastOrders } = useMemo(() => {
    const active: ApiOrder[] = [];
    const past: ApiOrder[] = [];
    for (const order of orders) {
      if (order.status === "completed" || order.status === "cancelled") {
        past.push(order);
      } else {
        active.push(order);
      }
    }
    return { activeOrders: active, pastOrders: past };
  }, [orders]);

  async function handleCopyOrderCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedOrderCode(code);
      toast.success(`ID ${code} copiado`);
      setTimeout(() => {
        setCopiedOrderCode((curr) => (curr === code ? null : curr));
      }, 1800);
    } catch {
      toast.error("No se pudo copiar");
    }
  }

  async function handleSaveProfile(event: FormEvent) {
    event.preventDefault();
    const phoneCheck = normalizePhoneCL(phone);
    if (!phoneCheck.normalized) {
      toast.error(phoneCheck.error ?? "Teléfono inválido");
      return;
    }
    setPhone(phoneCheck.normalized);

    setSavingProfile(true);
    try {
      const updated = await apiFetchJson<ApiUser>("/api/v1/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phoneCheck.normalized,
        }),
      });
      setUser(updated);
      toast.success("Datos actualizados");
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.detail);
      } else {
        toast.error("No se pudieron guardar tus datos");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    await logout();
    router.replace("/");
  }

  if (authLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-yaya-bg text-sm text-yaya-muted">
        Cargando tu cuenta…
      </main>
    );
  }

  const navItems: {
    id: AccountTab;
    label: string;
    shortLabel: string;
    icon: typeof Clock;
    badge?: number;
  }[] = [
    {
      id: "active",
      label: "Pedidos en curso",
      shortLabel: "En curso",
      icon: Clock,
      badge: activeOrders.length > 0 ? activeOrders.length : undefined,
    },
    {
      id: "history",
      label: "Historial",
      shortLabel: "Historial",
      icon: History,
      badge: pastOrders.length > 0 ? pastOrders.length : undefined,
    },
    {
      id: "profile",
      label: "Mis datos",
      shortLabel: "Mis datos",
      icon: UserIcon,
    },
  ];

  const displayedOrders = activeTab === "active" ? activeOrders : pastOrders;

  return (
    <div className="min-h-screen bg-yaya-bg pb-24 text-yaya-wine md:pb-10">
      <AdminPushSync isAdmin={Boolean(user)} />
      {/* Header superior tipo Dashboard */}
      <header className="sticky top-0 z-30 border-b border-yaya-wine/10 bg-yaya-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 md:px-6">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-serif text-2xl font-semibold italic">
                Yaya<span className="text-yaya-accent">.</span>
              </span>
            </Link>
            <span className="font-serif text-base font-medium">
              · Hola,{" "}
              <span className="italic text-yaya-accent">
                {user.full_name?.trim().split(/\s+/)[0] || "bienvenida"}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {user.role === "admin" && (
              <Link
                href="/admin"
                className={buttonStyles({ variant: "surface", size: "sm" })}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Panel Admin</span>
              </Link>
            )}
            <Link
              href="/"
              className={buttonStyles({ variant: "surface", size: "sm" })}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ver tienda</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className={buttonStyles({ variant: "surface", size: "icon-sm" })}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Cuerpo principal: Sidebar Desktop + Contenido */}
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 px-4 pt-5 md:flex-row md:px-6 md:pt-7">
        {/* Sidebar lateral (solo Desktop) */}
        <aside
          aria-label="Menú de cliente"
          className="hidden w-56 shrink-0 md:block"
        >
          <div className="sticky top-20 rounded-3xl border border-yaya-wine/10 bg-yaya-white p-3 shadow-sm">
            <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-yaya-muted">
              Mi cuenta
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`yaya-transition flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm font-medium ${
                      isActive
                        ? "bg-yaya-wine text-yaya-white shadow-sm"
                        : "text-yaya-wine/80 hover:bg-yaya-surface hover:text-yaya-wine"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isActive
                            ? "bg-yaya-accent text-yaya-white"
                            : "bg-yaya-accent/15 text-yaya-accent"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-yaya-wine/10 pt-3">
              <Link
                href="/"
                className="yaya-transition flex items-center gap-3 rounded-2xl px-3.5 py-2 text-xs font-medium text-yaya-muted hover:bg-yaya-surface hover:text-yaya-wine"
              >
                <Store className="h-3.5 w-3.5" />
                <span>Ir a la vitrina</span>
              </Link>
            </div>
          </div>
        </aside>

        {/* Área de contenido */}
        <main className="min-w-0 flex-1 space-y-4">
          <div>
            <h1 className="font-serif text-3xl font-medium">
              {activeTab === "active"
                ? "Pedidos en curso"
                : activeTab === "history"
                  ? "Historial de pedidos"
                  : "Mis datos"}
            </h1>
            <p className="text-xs text-yaya-muted">{user.email}</p>
          </div>

          {activeTab !== "profile" && (
            <section className="space-y-4">
              {loadingOrders ? (
                <div className="rounded-3xl bg-yaya-surface p-8 text-center text-xs text-yaya-muted">
                  Cargando tus solicitudes…
                </div>
              ) : displayedOrders.length === 0 ? (
                <div className="rounded-4xl bg-yaya-surface px-6 py-12 text-center">
                  <PackageCheck className="mx-auto h-8 w-8 text-yaya-muted" />
                  <h2 className="mt-3 font-serif text-2xl">
                    {activeTab === "active"
                      ? "No tienes pedidos en curso"
                      : "Aún no tienes pedidos finalizados"}
                  </h2>
                  <p className="mt-1 text-xs text-yaya-muted">
                    Cuando envíes una solicitud desde el carrito, aparecerá aquí
                    con su estado en tiempo real.
                  </p>
                  <Link
                    href="/#catalogo"
                    className={buttonStyles({
                      variant: "primary",
                      size: "md",
                      className: "mt-5",
                    })}
                  >
                    Explorar catálogo
                  </Link>
                </div>
              ) : (
                displayedOrders.map((order) => {
                  const statusMeta =
                    ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending;
                  const whatsappUrl = buildCustomerOrderWhatsAppUrl(
                    whatsappPhone,
                    order
                  );
                  const isCopied = copiedOrderCode === order.order_code;

                  return (
                    <article
                      key={order.id}
                      className="overflow-hidden rounded-3xl border border-yaya-wine/20 bg-yaya-white shadow-md"
                    >
                      {/* Cabecera de la card */}
                      <div className="border-b border-yaya-wine/15 bg-yaya-surface px-5 py-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h2 className="font-serif text-2xl font-semibold leading-none">
                              {order.order_code}
                            </h2>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyOrderCode(order.order_code)
                              }
                              aria-label={`Copiar ID ${order.order_code}`}
                              title="Copiar ID"
                              className="inline-flex items-center gap-1 rounded-full bg-yaya-white px-2.5 py-1 text-[11px] font-medium text-yaya-wine transition-colors hover:bg-yaya-wine hover:text-yaya-white"
                            >
                              {isCopied ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>{isCopied ? "Copiado" : "Copiar"}</span>
                            </button>
                          </div>

                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="mt-2 text-left text-xs text-yaya-muted">
                          <p>
                            <strong className="text-yaya-wine">Fecha:</strong>{" "}
                            {new Date(order.created_at).toLocaleString("es-CL", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </p>
                          <p className="mt-0.5">{statusMeta.description}</p>
                        </div>
                      </div>

                      {/* Cuerpo de la card */}
                      <div className="p-5">
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {order.items.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center gap-2.5 rounded-2xl border border-yaya-wine/10 bg-yaya-bg p-2"
                            >
                              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-yaya-surface">
                                <Image
                                  src={
                                    item.image_url_snapshot ||
                                    "/mock/aros-chunky-oro.jpg"
                                  }
                                  alt={item.product_name}
                                  fill
                                  sizes="44px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold">
                                  {item.product_name}
                                </p>
                                <p className="text-[11px] text-yaya-muted">
                                  {item.quantity} ×{" "}
                                  {formatCLP(item.unit_price_clp)} ·{" "}
                                  {item.product_sku}
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>

                        {/* Pie de la card: Total destacado a la derecha + botones en una sola línea */}
                        <div className="mt-4 flex flex-col gap-3 border-t border-yaya-wine/10 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="order-2 grid grid-cols-2 gap-2 sm:order-1 sm:flex sm:items-center">
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={buttonStyles({
                                variant: "primary",
                                size: "sm",
                                className: "w-full sm:w-auto",
                              })}
                            >
                              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0 text-yaya-whatsapp" />
                              <span>WhatsApp</span>
                            </a>

                            <Link
                              href={`/pedido/${order.order_code}?token=${encodeURIComponent(order.tracking_token)}`}
                              className={buttonStyles({
                                variant: "surface",
                                size: "sm",
                                className: "w-full sm:w-auto",
                              })}
                            >
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                              <span>Seguimiento</span>
                            </Link>
                          </div>

                          <div className="order-1 flex items-baseline justify-end gap-2 sm:order-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-yaya-muted">
                              Total
                            </span>
                            <span className="font-serif text-2xl font-bold text-yaya-accent">
                              {formatCLP(order.total_clp)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          )}

          {activeTab === "profile" && (
            <div className="max-w-2xl space-y-5">
              <PushNotificationsCard variant="customer" />

              <form
                onSubmit={handleSaveProfile}
                className="space-y-4 rounded-4xl bg-yaya-surface p-6"
              >
                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-1 block text-xs font-medium"
                  >
                    Nombre completo
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-phone"
                    className="mb-1 block text-xs font-medium"
                  >
                    Teléfono / WhatsApp
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    required
                    minLength={7}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onBlur={() => {
                      const check = normalizePhoneCL(phone);
                      if (check.normalized) {
                        setPhone(check.normalized);
                      }
                    }}
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-yaya-muted">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email}
                    className="w-full rounded-2xl border border-yaya-wine/10 bg-yaya-white/60 px-4 py-2.5 text-sm text-yaya-muted"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className={buttonStyles({
                    variant: "primary",
                    size: "md",
                    className: "disabled:opacity-60",
                  })}
                >
                  <Save className="h-4 w-4" />
                  <span>{savingProfile ? "Guardando…" : "Guardar cambios"}</span>
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Barra inferior móvil */}
      <nav
        aria-label="Navegación de mi cuenta"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-yaya-wine/10 bg-yaya-white/95 backdrop-blur-lg md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`yaya-transition relative flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium ${
                  isActive ? "text-yaya-accent" : "text-yaya-muted"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{tab.shortLabel}</span>
                {tab.badge !== undefined && (
                  <span className="absolute right-4 top-1 h-2 w-2 rounded-full bg-yaya-accent" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-expanded={sheetOpen}
            className="yaya-transition flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-medium text-yaya-muted"
          >
            <Menu className="h-5 w-5" />
            <span>Más</span>
          </button>
        </div>
      </nav>

      {/* Bottom sheet de opciones en móvil */}
      {sheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Más opciones de mi cuenta"
          onClick={() => setSheetOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-yaya-wine/35 backdrop-blur-sm md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="yaya-sheet-up w-full max-w-lg rounded-t-3xl border-t border-yaya-wine/10 bg-yaya-bg px-5 pb-8 pt-3 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-yaya-wine/20" />
            <div className="flex items-center justify-between pb-3">
              <div>
                <span className="block font-serif text-xl font-medium">
                  Más opciones
                </span>
                <span className="text-[11px] text-yaya-muted">{user.email}</span>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Cerrar menú"
                className={buttonStyles({ variant: "surface", size: "icon-sm" })}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="flex w-full items-center gap-3 rounded-2xl bg-yaya-wine px-4 py-3 text-sm font-medium text-yaya-white"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Ir al Panel Admin</span>
                </Link>
              )}
              <Link
                href="/"
                className="flex w-full items-center gap-3 rounded-2xl bg-yaya-surface px-4 py-3 text-sm font-medium text-yaya-wine"
              >
                <Store className="h-4 w-4" />
                <span>Volver a la tienda</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSheetOpen(false);
                  void handleLogout();
                }}
                className="flex w-full items-center gap-3 rounded-2xl bg-yaya-surface px-4 py-3 text-left text-sm font-medium text-yaya-accent"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
