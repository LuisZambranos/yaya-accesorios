"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCheck,
  Copy,
  ExternalLink,
  Images,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AdminOrdersPanel } from "@/components/admin/AdminOrdersPanel";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminPushSync } from "@/components/admin/AdminPushSync";
import { AdminShell, AdminTab } from "@/components/admin/AdminShell";
import { BulkUploadModal } from "@/components/admin/BulkUploadModal";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { PushNotificationsCard } from "@/components/admin/PushNotificationsCard";
import { useAuth } from "@/components/AuthProvider";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/apiClient";
import {
  ApiAdminOrder,
  ApiAdminOrderListResponse,
  ApiAdminOrderStats,
  ApiCategory,
  ApiProduct,
  ApiProductListResponse,
  ApiStoreSettings,
  ApiUser,
  AvailabilityMode,
} from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";

const DEFAULT_CATEGORIES = [
  { name: "Aros", display_order: 1 },
  { name: "Collares", display_order: 2 },
  { name: "Pulseras", display_order: 3 },
  { name: "Anillos", display_order: 4 },
];

const ADMIN_PAGE_STEP = 40;

type ReviewFilter = "all" | "pending" | "reviewed";
type AvailabilityFilter = "all" | AvailabilityMode;

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown };
    if (typeof data.detail === "string") {
      return `${fallback} (HTTP ${res.status}): ${data.detail}`;
    }
  } catch {
    // Ignora si no hay JSON
  }
  return `${fallback} (HTTP ${res.status})`;
}

export function AdminDashboard() {
  const router = useRouter();
  const { logout } = useAuth();
  const [user, setUser] = useState<ApiUser | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [orders, setOrders] = useState<ApiAdminOrder[]>([]);
  const [orderStats, setOrderStats] = useState<ApiAdminOrderStats | null>(null);
  const [initialOrderCode, setInitialOrderCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(0);
  const [visibleLimit, setVisibleLimit] = useState<number>(ADMIN_PAGE_STEP);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategories, setCreatingCategories] = useState(false);

  // Pestaña activa del dashboard (overview por defecto al entrar)
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Configuración editable de la tienda (WhatsApp, correo, nombre)
  const [storeName, setStoreName] = useState("Accesorios Yaya");
  const [whatsappPhone, setWhatsappPhone] = useState("56912345678");
  const [contactEmail, setContactEmail] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);

  const toast = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleCopyValue(key: string, label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(`${label} copiado: ${value}`);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      toast.error("No se pudo copiar al portapapeles");
    }
  }
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadData = useCallback(async () => {
    setActionError(null);
    try {
      const meRes = await apiFetch("/api/v1/auth/me", { cache: "no-store" });
      if (!meRes.ok) {
        router.replace("/login?next=/admin");
        return;
      }
      const meData = (await meRes.json()) as ApiUser;
      if (meData.role !== "admin") {
        router.replace("/");
        return;
      }
      setUser(meData);

      const [catRes, prodRes, settingsRes, ordersRes, orderStatsRes] =
        await Promise.all([
          fetch("/api/v1/categories", { cache: "no-store" }),
          apiFetch("/api/v1/products/admin?page_size=600", { cache: "no-store" }),
          fetch("/api/v1/settings", { cache: "no-store" }),
          apiFetch("/api/v1/admin/orders?page_size=100", { cache: "no-store" }),
          apiFetch("/api/v1/admin/orders/stats", { cache: "no-store" }),
        ]);

      if (catRes.ok) {
        setCategories((await catRes.json()) as ApiCategory[]);
      }
      if (prodRes.ok) {
        const prodData = (await prodRes.json()) as ApiProductListResponse;
        setProducts(prodData.items);
      }
      if (settingsRes.ok) {
        const s = (await settingsRes.json()) as ApiStoreSettings;
        setStoreName(s.store_name);
        setWhatsappPhone(s.whatsapp_phone);
        setContactEmail(s.contact_email ?? "");
      }
      if (ordersRes.ok) {
        const oData = (await ordersRes.json()) as ApiAdminOrderListResponse;
        setOrders(oData.items);
      }
      if (orderStatsRes.ok) {
        setOrderStats((await orderStatsRes.json()) as ApiAdminOrderStats);
      }
    } catch {
      setActionError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const tabParam = sp.get("tab");
      const orderParam = sp.get("order");
      if (
        tabParam === "orders" ||
        tabParam === "inventory" ||
        tabParam === "categories" ||
        tabParam === "settings"
      ) {
        setActiveTab(tabParam);
      }
      if (orderParam) {
        setInitialOrderCode(orderParam);
        setActiveTab("orders");
      }
    }
    loadData();
  }, [loadData]);

  const existingSkus = useMemo(() => products.map((p) => p.sku), [products]);

  const reviewCounts = useMemo(() => {
    let pending = 0;
    for (const p of products) {
      if (p.needs_review) pending += 1;
    }
    return {
      all: products.length,
      pending,
      reviewed: products.length - pending,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (reviewFilter === "pending" && !p.needs_review) return false;
      if (reviewFilter === "reviewed" && p.needs_review) return false;
      if (
        availabilityFilter !== "all" &&
        (p.availability_mode ?? (p.is_available ? "in_stock" : "out_of_stock")) !==
          availabilityFilter
      ) {
        return false;
      }
      if (selectedCategoryId > 0 && p.category_id !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        (p.measure_or_fit?.toLowerCase().includes(q) ?? false) ||
        (p.category?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [products, search, reviewFilter, availabilityFilter, selectedCategoryId]);

  const visibleProducts = filteredProducts.slice(0, visibleLimit);

  async function handleLogout() {
    await logout();
    router.replace("/login?next=/admin");
  }

  async function handleSaveSettings(event: FormEvent) {
    event.preventDefault();
    setActionError(null);
    setSettingsSavedMsg(null);
    setSavingSettings(true);

    try {
      const res = await fetch("/api/v1/settings", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          store_name: storeName,
          whatsapp_phone: whatsappPhone,
          contact_email: contactEmail,
        }),
      });

      if (!res.ok) {
        setActionError(
          await extractErrorMessage(res, "Error guardando configuración")
        );
        return;
      }

      const updated = (await res.json()) as ApiStoreSettings;
      setStoreName(updated.store_name);
      setWhatsappPhone(updated.whatsapp_phone);
      setContactEmail(updated.contact_email ?? "");
      setSettingsSavedMsg("Configuración guardada y aplicada en la tienda.");
      toast.success("Configuración guardada");
    } catch {
      setActionError("Error de red al guardar la configuración.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleToggleAvailable(product: ApiProduct) {
    setActionError(null);
    const nextValue = !product.is_available;
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, is_available: nextValue } : p))
    );

    const res = await fetch(`/api/v1/products/${product.id}/availability`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_available: nextValue }),
    });

    if (!res.ok) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_available: product.is_available } : p
        )
      );
      const msg = await extractErrorMessage(res, "No se pudo cambiar disponibilidad");
      setActionError(msg);
      toast.error(msg);
    }
  }

  async function handleMarkReviewed(product: ApiProduct) {
    setActionError(null);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, needs_review: false } : p))
    );

    const res = await fetch(`/api/v1/products/${product.id}/review`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ needs_review: false }),
    });

    if (res.ok) {
      toast.success(`${product.sku} marcada como revisada`);
    } else {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, needs_review: true } : p))
      );
      toast.error("No se pudo actualizar el estado de revisión");
    }
  }

  function handleDeleteProduct(product: ApiProduct) {
    setConfirmState({
      title: `¿Eliminar "${product.name}" (${product.sku})?`,
      description:
        "Se quitará del catálogo y también se eliminarán sus fotos de Cloudinary.",
      confirmLabel: "Eliminar joya",
      onConfirm: async () => {
        setActionError(null);
        const res = await fetch(`/api/v1/products/${product.id}`, {
          method: "DELETE",
          credentials: "include",
        });
        if (res.ok) {
          setProducts((prev) => prev.filter((p) => p.id !== product.id));
          toast.success(`"${product.name}" eliminada`);
        } else {
          const msg = await extractErrorMessage(res, "No se pudo eliminar");
          setActionError(msg);
          toast.error(msg);
        }
      },
    });
  }

  async function handleSeedDefaultCategories() {
    setActionError(null);
    setCreatingCategories(true);
    try {
      for (const cat of DEFAULT_CATEGORIES) {
        const res = await fetch("/api/v1/categories", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cat),
        });
        if (!res.ok && res.status !== 409) {
          setActionError(
            await extractErrorMessage(res, "Error creando categorías")
          );
          break;
        }
      }
      const catRes = await fetch("/api/v1/categories", { cache: "no-store" });
      if (catRes.ok) {
        setCategories((await catRes.json()) as ApiCategory[]);
      }
    } finally {
      setCreatingCategories(false);
    }
  }

  async function handleCreateCategory(event: FormEvent) {
    event.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    setActionError(null);
    const res = await fetch("/api/v1/categories", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: trimmed,
        display_order: categories.length + 1,
      }),
    });
    if (res.ok) {
      const created = (await res.json()) as ApiCategory;
      setCategories((prev) => [...prev, created]);
      setNewCategoryName("");
      toast.success(`Categoría "${created.name}" creada`);
    } else {
      const msg = await extractErrorMessage(res, "No se pudo crear la categoría");
      setActionError(msg);
      toast.error(msg);
    }
  }

  function handleDeleteCategory(category: ApiCategory) {
    setConfirmState({
      title: `¿Eliminar categoría "${category.name}"?`,
      description: "Solo se puede eliminar si no tiene joyas asociadas.",
      confirmLabel: "Eliminar categoría",
      onConfirm: async () => {
        setActionError(null);
        const res = await fetch(`/api/v1/categories/${category.id}`, {
          method: "DELETE",
          credentials: "include",
        });
        if (res.ok) {
          setCategories((prev) => prev.filter((c) => c.id !== category.id));
          if (selectedCategoryId === category.id) setSelectedCategoryId(0);
          toast.success(`Categoría "${category.name}" eliminada`);
        } else {
          const msg = await extractErrorMessage(
            res,
            "No se pudo eliminar la categoría"
          );
          setActionError(msg);
          toast.error(msg);
        }
      },
    });
  }

  if (loading || user?.role !== "admin") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-yaya-bg text-sm text-yaya-muted">
        Verificando acceso al panel…
      </main>
    );
  }

  return (
    <AdminShell
      activeTab={activeTab}
      onTabChange={(tab) => {
        setSettingsSavedMsg(null);
        setActiveTab(tab);
      }}
      user={user}
      pendingCount={reviewCounts.pending}
      ordersBadgeCount={
        (orderStats?.pending ?? 0) + (orderStats?.checking_supplier ?? 0)
      }
      onLogout={handleLogout}
    >
      <AdminPushSync isAdmin={user?.role === "admin"} />
      {actionError && (
        <div
          role="alert"
          className="rounded-2xl bg-yaya-accent/10 px-4 py-3 text-xs font-medium text-yaya-accent"
        >
          {actionError}
        </div>
      )}

      {activeTab === "overview" && (
        <AdminOverview
          products={products}
          categories={categories}
          orderStats={orderStats}
          contactEmail={contactEmail}
          onNavigate={setActiveTab}
          onOpenNewProduct={() => {
            setEditingProduct(null);
            setModalOpen(true);
          }}
          onOpenBulkUpload={() => setBulkOpen(true)}
          onOpenPendingReview={() => {
            setReviewFilter("pending");
            setVisibleLimit(ADMIN_PAGE_STEP);
            setActiveTab("inventory");
          }}
        />
      )}

      {activeTab === "orders" && (
        <AdminOrdersPanel
          orders={orders}
          stats={orderStats}
          initialOrderCode={initialOrderCode}
          onOrderUpdated={(updated) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? updated : o))
            );
            apiFetch("/api/v1/admin/orders/stats", { cache: "no-store" })
              .then((r) => (r.ok ? r.json() : null))
              .then((s) => {
                if (s) setOrderStats(s as ApiAdminOrderStats);
              })
              .catch(() => {});
            apiFetch("/api/v1/products/admin?page_size=600", {
              cache: "no-store",
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((p) => {
                if (p) setProducts((p as ApiProductListResponse).items);
              })
              .catch(() => {});
          }}
        />
      )}

      {/* Pestaña Configuración */}
      {activeTab === "settings" && (
        <div className="space-y-5">
          <PwaInstallPrompt />
          <PushNotificationsCard />

          <section className="rounded-3xl border border-yaya-wine/10 bg-yaya-white p-5 shadow-sm sm:p-6">
          <h1 className="font-serif text-3xl font-medium">
            Configuración de la tienda
          </h1>
          <p className="mt-1 text-xs text-yaya-muted">
            Define el número de WhatsApp y correo donde llegarán las consultas de tus clientas.
          </p>

          <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cfg-whatsapp"
                  className="mb-1 block text-xs font-medium"
                >
                  WhatsApp de pedidos (código país + número)
                </label>
                <input
                  id="cfg-whatsapp"
                  type="tel"
                  required
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  placeholder="56912345678"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-email"
                  className="mb-1 block text-xs font-medium"
                >
                  Correo de contacto (opcional)
                </label>
                <input
                  id="cfg-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="contacto@yaya.cl"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="cfg-name"
                className="mb-1 block text-xs font-medium"
              >
                Nombre de la tienda
              </label>
              <input
                id="cfg-name"
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
              />
            </div>

            {settingsSavedMsg && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-yaya-wine">
                <Check className="h-3.5 w-3.5 text-yaya-success" />
                <span>{settingsSavedMsg}</span>
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className={buttonStyles({ variant: "primary", size: "md" })}
              >
                {savingSettings ? "Guardando…" : "Guardar configuración"}
              </button>
            </div>
          </form>
        </section>
        </div>
      )}

      {/* Pestaña Categorías */}
      {activeTab === "categories" && (
        <section className="space-y-4">
          <div>
            <h1 className="font-serif text-3xl font-medium">Categorías</h1>
            <p className="mt-1 text-xs text-yaya-muted">
              Organiza cómo se agrupan tus joyas en la vitrina principal.
            </p>
          </div>

          {categories.length === 0 ? (
            <div className="rounded-3xl border border-yaya-wine/10 bg-yaya-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-yaya-gold">
                <Sparkles className="h-4 w-4" />
                <span>Primer paso</span>
              </div>
              <h2 className="mt-1 font-serif text-2xl font-medium">
                Crea tus categorías iniciales
              </h2>
              <p className="mt-1 text-xs text-yaya-muted">
                Antes de subir tu primera joya, crea Aros, Collares, Pulseras y Anillos con un toque.
              </p>
              <button
                type="button"
                disabled={creatingCategories}
                onClick={handleSeedDefaultCategories}
                className={buttonStyles({
                  variant: "primary",
                  size: "md",
                  className: "mt-4",
                })}
              >
                {creatingCategories
                  ? "Creando categorías…"
                  : "Crear Aros, Collares, Pulseras y Anillos"}
              </button>
            </div>
          ) : (
            <div className="rounded-3xl border border-yaya-wine/10 bg-yaya-white p-5 shadow-sm space-y-4">
              <form onSubmit={handleCreateCategory} className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Nombre de nueva categoría…"
                  className="flex-1 rounded-full border border-yaya-wine/15 bg-yaya-bg px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
                />
                <button
                  type="submit"
                  className={buttonStyles({ variant: "primary", size: "md" })}
                >
                  <Plus className="h-4 w-4" />
                  <span>Agregar</span>
                </button>
              </form>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {categories.map((cat) => {
                  const count = products.filter((p) => p.category_id === cat.id).length;
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between rounded-2xl bg-yaya-surface/75 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium">{cat.name}</p>
                        <p className="text-[11px] text-yaya-muted">
                          {count} {count === 1 ? "joya" : "joyas"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        aria-label={`Eliminar categoría ${cat.name}`}
                        className={buttonStyles({ variant: "icon", size: "icon-sm" })}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-yaya-accent" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Pestaña Inventario */}
      {activeTab === "inventory" && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-serif text-3xl font-medium">Inventario</h1>
              <p className="mt-1 text-xs text-yaya-muted">
                Edita stock, precios o fotos de tus {products.length} joyas.
              </p>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-3xl bg-yaya-surface px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId(0);
                  setVisibleLimit(ADMIN_PAGE_STEP);
                }}
                className={buttonStyles({
                  variant: selectedCategoryId === 0 ? "primary" : "secondary",
                  size: "sm",
                  className: "px-3 py-1 text-[11px]",
                })}
              >
                Todas
              </button>
              {categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(isSelected ? 0 : cat.id);
                      setVisibleLimit(ADMIN_PAGE_STEP);
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                      isSelected
                        ? "bg-yaya-wine text-yaya-white"
                        : "bg-yaya-white text-yaya-wine"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          )}

        {/* Filtro rápido de estado de revisión (carga inicial vs revisados) */}
        {products.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setReviewFilter("all");
                setVisibleLimit(ADMIN_PAGE_STEP);
              }}
              className={buttonStyles({
                variant: reviewFilter === "all" ? "primary" : "surface",
                size: "sm",
              })}
            >
              Todas ({reviewCounts.all})
            </button>
            <button
              type="button"
              onClick={() => {
                setReviewFilter("pending");
                setVisibleLimit(ADMIN_PAGE_STEP);
              }}
              className={buttonStyles({
                variant: reviewFilter === "pending" ? "primary" : "surface",
                size: "sm",
              })}
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-yaya-accent" />
              <span>Pendientes de revisar ({reviewCounts.pending})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setReviewFilter("reviewed");
                setVisibleLimit(ADMIN_PAGE_STEP);
              }}
              className={buttonStyles({
                variant: reviewFilter === "reviewed" ? "primary" : "surface",
                size: "sm",
              })}
            >
              Revisadas ({reviewCounts.reviewed})
            </button>

            <span className="mx-1 hidden h-4 w-px bg-yaya-wine/15 sm:inline-block" />

            {(
              [
                { id: "all", label: "Todo stock" },
                { id: "in_stock", label: "En stock" },
                { id: "on_demand", label: "Bajo pedido" },
                { id: "out_of_stock", label: "Agotado" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setAvailabilityFilter(opt.id);
                  setVisibleLimit(ADMIN_PAGE_STEP);
                }}
                className={buttonStyles({
                  variant: availabilityFilter === opt.id ? "primary" : "surface",
                  size: "sm",
                })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Buscador + Botones Carga masiva y Nueva Joya */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-yaya-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleLimit(ADMIN_PAGE_STEP);
              }}
              placeholder="Buscar por código SKU (ej. CO195), nombre o material…"
              className="w-full rounded-full border border-yaya-wine/15 bg-yaya-white py-3 pl-10 pr-4 text-sm outline-none focus:border-yaya-wine"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className={buttonStyles({ variant: "surface", size: "lg" })}
            >
              <Images className="h-4 w-4 text-yaya-accent" />
              <span>Carga masiva</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              <Plus className="h-4 w-4" />
              <span>Nueva joya</span>
            </button>
          </div>
        </div>

        {/* Lista mobile-first de productos */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl bg-yaya-surface px-6 py-14 text-center">
            <p className="font-serif text-2xl">
              {products.length === 0
                ? "Aún no hay joyas cargadas"
                : "Sin resultados para tu filtro"}
            </p>
            <p className="mt-1 text-xs text-yaya-muted">
              {products.length === 0
                ? 'Toca "Nueva joya" para sacar una foto y publicarla en segundos.'
                : "Prueba con otro código SKU, categoría o estado de revisión."}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {visibleProducts.map((product) => {
                const thumb = product.images[0]?.url;
                return (
                  <article
                    key={product.id}
                    className="flex items-center gap-3 rounded-3xl bg-yaya-surface p-3 sm:gap-4 sm:p-4"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-yaya-wine/10 bg-yaya-white">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[10px] text-yaya-muted">
                          Sin foto
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyValue(`sku-${product.id}`, "SKU", product.sku)
                          }
                          title="Copiar SKU"
                          className="inline-flex items-center gap-1 rounded-md bg-yaya-white px-2 py-0.5 text-[10px] font-bold tracking-wider text-yaya-wine transition-colors hover:bg-yaya-wine hover:text-yaya-white"
                        >
                          <span>{product.sku}</span>
                          {copiedKey === `sku-${product.id}` ? (
                            <Check className="h-3 w-3 text-yaya-success" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-60" />
                          )}
                        </button>
                        {product.availability_mode === "on_demand" && (
                          <Badge variant="gold">Bajo pedido</Badge>
                        )}
                        {product.is_featured && (
                          <Badge variant="accent">Portada</Badge>
                        )}
                        {product.needs_review && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setModalOpen(true);
                            }}
                            title="Toca para revisar cantidad o datos"
                            className="inline-flex items-center gap-1.5 rounded-full border border-yaya-gold/50 bg-yaya-gold/15 px-2.5 py-0.5 text-[10px] font-semibold text-yaya-wine transition-colors hover:bg-yaya-gold/25"
                          >
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-yaya-accent" />
                            <span>Carga inicial · Revisar</span>
                          </button>
                        )}
                      </div>

                      <h3 className="mt-1 truncate font-serif text-lg font-medium">
                        {product.name}
                      </h3>

                      <p className="truncate text-xs text-yaya-muted">
                        {product.category?.name ?? "Sin categoría"} · {product.material}
                        {product.measure_or_fit ? ` · ${product.measure_or_fit}` : ""}
                      </p>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span className="text-sm font-semibold">
                          {formatCLP(product.price_clp)}
                        </span>
                        <span className="text-[11px] text-yaya-muted">
                          {product.availability_mode === "on_demand" ? (
                            "Bajo pedido"
                          ) : (product.reserved_stock ?? 0) > 0 ? (
                            <>
                              Físico: <strong>{product.stock}</strong> ·
                              Reservado:{" "}
                              <strong className="text-yaya-accent">
                                {product.reserved_stock}
                              </strong>{" "}
                              · Disp:{" "}
                              <strong>
                                {product.available_stock ??
                                  Math.max(
                                    0,
                                    product.stock - (product.reserved_stock ?? 0)
                                  )}
                              </strong>
                            </>
                          ) : (
                            <>
                              Stock: <strong>{product.stock}</strong>
                            </>
                          )}
                        </span>
                      </div>

                      {(product.supplier_name ||
                        product.supplier_sku ||
                        product.supplier_url ||
                        product.supplier_note) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {product.supplier_name && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyValue(
                                  `prov-${product.id}`,
                                  "Proveedor",
                                  product.supplier_name!
                                )
                              }
                              title="Copiar nombre del proveedor"
                              className="inline-flex items-center gap-1 rounded-full bg-yaya-white px-2.5 py-0.5 text-[11px] text-yaya-wine transition-colors hover:bg-yaya-wine/10"
                            >
                              <span className="text-yaya-muted">Prov:</span>
                              <span className="font-medium">
                                {product.supplier_name}
                              </span>
                              {copiedKey === `prov-${product.id}` ? (
                                <Check className="h-3 w-3 text-yaya-success" />
                              ) : (
                                <Copy className="h-3 w-3 text-yaya-muted" />
                              )}
                            </button>
                          )}

                          {product.supplier_sku && (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyValue(
                                  `prov-sku-${product.id}`,
                                  "SKU proveedor",
                                  product.supplier_sku!
                                )
                              }
                              title="Copiar SKU del proveedor"
                              className="inline-flex items-center gap-1 rounded-full bg-yaya-white px-2.5 py-0.5 text-[11px] text-yaya-wine transition-colors hover:bg-yaya-wine/10"
                            >
                              <span className="text-yaya-muted">SKU Prov:</span>
                              <span className="font-semibold">
                                {product.supplier_sku}
                              </span>
                              {copiedKey === `prov-sku-${product.id}` ? (
                                <Check className="h-3 w-3 text-yaya-success" />
                              ) : (
                                <Copy className="h-3 w-3 text-yaya-muted" />
                              )}
                            </button>
                          )}

                          {product.supplier_url && (
                            <a
                              href={product.supplier_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Abrir tienda del proveedor en nueva pestaña"
                              className="inline-flex items-center gap-1 rounded-full bg-yaya-wine px-2.5 py-0.5 text-[11px] font-medium text-yaya-white transition-opacity hover:opacity-90"
                            >
                              <span>Abrir tienda</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}

                          {product.supplier_note && (
                            <span className="truncate text-[11px] italic text-yaya-muted">
                              {product.supplier_note}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailable(product)}
                        className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                          product.is_available
                            ? "bg-yaya-success/15 text-yaya-wine"
                            : "bg-yaya-white text-yaya-muted"
                        }`}
                      >
                        {product.is_available ? "Disponible" : "Agotado"}
                      </button>

                      <div className="flex items-center gap-1">
                        {product.needs_review && (
                          <button
                            type="button"
                            onClick={() => handleMarkReviewed(product)}
                            aria-label={`Marcar ${product.sku} como revisada`}
                            title="Marcar como revisada (sin abrir)"
                            className={buttonStyles({
                              variant: "icon",
                              size: "icon-sm",
                            })}
                          >
                            <CheckCheck className="h-3.5 w-3.5 text-yaya-success" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setModalOpen(true);
                          }}
                          aria-label={`Editar ${product.name}`}
                          title="Editar joya"
                          className={buttonStyles({ variant: "icon", size: "icon-sm" })}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          aria-label={`Eliminar ${product.name}`}
                          title="Eliminar joya"
                          className={buttonStyles({ variant: "icon", size: "icon-sm" })}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-yaya-accent" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {visibleLimit < filteredProducts.length && (
              <div className="flex flex-col items-center gap-2 pt-4">
                <p className="text-xs text-yaya-muted">
                  Mostrando {visibleProducts.length} de {filteredProducts.length} joyas
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + ADMIN_PAGE_STEP)}
                  className={buttonStyles({ variant: "secondary", size: "md" })}
                >
                  Cargar más en la lista
                </button>
              </div>
            )}
          </>
        )}
        </section>
      )}

      {modalOpen && (
        <ProductFormModal
          categories={categories}
          existingSkus={existingSkus}
          initialProduct={editingProduct}
          onClose={() => setModalOpen(false)}
          onSaved={(saved) => {
            const wasEditing = Boolean(editingProduct);
            setProducts((prev) => {
              const exists = prev.some((p) => p.id === saved.id);
              return exists
                ? prev.map((p) => (p.id === saved.id ? saved : p))
                : [saved, ...prev];
            });
            setModalOpen(false);
            toast.success(wasEditing ? "Joya actualizada" : "Joya publicada");
          }}
        />
      )}

      {bulkOpen && (
        <BulkUploadModal
          categories={categories}
          existingSkus={existingSkus}
          onClose={() => setBulkOpen(false)}
          onCreatedMany={(created) => {
            setProducts((prev) => [...created, ...prev]);
          }}
        />
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        description={confirmState?.description ?? ""}
        confirmLabel={confirmState?.confirmLabel ?? "Confirmar"}
        loading={confirmLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
          } finally {
            setConfirmLoading(false);
            setConfirmState(null);
          }
        }}
      />
    </AdminShell>
  );
}
