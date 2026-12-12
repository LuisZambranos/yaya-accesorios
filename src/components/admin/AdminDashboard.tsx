"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ExternalLink,
  Images,
  LogOut,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { BulkUploadModal } from "@/components/admin/BulkUploadModal";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/Toast";
import {
  ApiCategory,
  ApiProduct,
  ApiProductListResponse,
  ApiStoreSettings,
  ApiUser,
} from "@/lib/apiTypes";
import { formatCLP } from "@/lib/format";

const DEFAULT_CATEGORIES = [
  { name: "Aros", display_order: 1 },
  { name: "Collares", display_order: 2 },
  { name: "Pulseras", display_order: 3 },
  { name: "Anillos", display_order: 4 },
];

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
  const [user, setUser] = useState<ApiUser | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategories, setCreatingCategories] = useState(false);

  // Configuración editable de la tienda (WhatsApp, correo, nombre)
  const [showSettings, setShowSettings] = useState(false);
  const [storeName, setStoreName] = useState("Accesorios Yaya");
  const [whatsappPhone, setWhatsappPhone] = useState("56912345678");
  const [contactEmail, setContactEmail] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);

  const toast = useToast();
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
      // Disparamos las 4 consultas en paralelo para evitar rondas secuenciales
      const [meRes, catRes, prodRes, settingsRes] = await Promise.all([
        fetch("/api/v1/auth/me", { credentials: "include" }),
        fetch("/api/v1/categories", { cache: "no-store" }),
        fetch("/api/v1/products?page_size=100", { cache: "no-store" }),
        fetch("/api/v1/settings", { cache: "no-store" }),
      ]);

      if (!meRes.ok) {
        router.replace("/admin/login");
        return;
      }
      const meData = (await meRes.json()) as ApiUser;
      setUser(meData);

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
    } catch {
      setActionError("No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        (p.category?.name.toLowerCase().includes(q) ?? false)
    );
  }, [products, search]);

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "include",
    });
    router.replace("/admin/login");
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
      setActionError(
        await extractErrorMessage(res, "No se pudo cambiar disponibilidad")
      );
    }
  }

  function handleDeleteProduct(product: ApiProduct) {
    setConfirmState({
      title: `¿Eliminar "${product.name}"?`,
      description: "Se quitará del catálogo y también se eliminarán sus fotos de Cloudinary.",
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
    } else {
      setActionError(
        await extractErrorMessage(res, "No se pudo crear la categoría")
      );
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
          toast.success(`Categoría "${category.name}" eliminada`);
        } else {
          const msg = await extractErrorMessage(res, "No se pudo eliminar la categoría");
          setActionError(msg);
          toast.error(msg);
        }
      },
    });
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-yaya-bg text-sm text-yaya-muted">
        Cargando panel de Accesorios Yaya…
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-yaya-bg pb-24 text-yaya-wine">
      {/* Header móvil limpio */}
      <header className="sticky top-0 z-30 border-b border-yaya-wine/10 bg-yaya-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 md:px-6">
          <div>
            <span className="font-serif text-2xl font-semibold italic">
              Yaya<span className="text-yaya-accent">.</span>{" "}
              <span className="font-sans text-xs font-medium not-italic text-yaya-muted">
                Admin
              </span>
            </span>
            {user && (
              <p className="text-[11px] text-yaya-muted">{user.email}</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSettingsSavedMsg(null);
                setShowSettings((prev) => !prev);
              }}
              aria-label="Configuración de la tienda"
              className={buttonStyles({
                variant: showSettings ? "primary" : "surface",
                size: "sm",
              })}
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Configuración</span>
            </button>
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
              className={buttonStyles({ variant: "surface", size: "icon-sm" })}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6 md:px-6">
        {actionError && (
          <div
            role="alert"
            className="rounded-2xl bg-yaya-accent/10 px-4 py-3 text-xs font-medium text-yaya-accent"
          >
            {actionError}
          </div>
        )}

        {/* Panel desplegable de Configuración (WhatsApp, correo, nombre) */}
        {showSettings && (
          <section className="rounded-3xl bg-yaya-surface p-5 sm:p-6">
            <h2 className="font-serif text-2xl font-medium">
              Configuración de la tienda
            </h2>
            <p className="mt-1 text-xs text-yaya-muted">
              Define el número de WhatsApp y correo donde llegarán las consultas de tus clientas.
            </p>

            <form onSubmit={handleSaveSettings} className="mt-4 space-y-4">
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

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className={buttonStyles({ variant: "surface", size: "sm" })}
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className={buttonStyles({ variant: "primary", size: "sm" })}
                >
                  {savingSettings ? "Guardando…" : "Guardar configuración"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Bloque de categorías iniciales si la BD está vacía */}
        {categories.length === 0 ? (
          <section className="rounded-3xl bg-yaya-surface p-5">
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
          </section>
        ) : (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-yaya-surface px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <Badge key={cat.id} variant="white" className="pr-1.5">
                  <span>{cat.name}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    aria-label={`Eliminar categoría ${cat.name}`}
                    className="rounded-full p-0.5 text-yaya-muted transition-colors hover:bg-yaya-surface hover:text-yaya-accent"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <form onSubmit={handleCreateCategory} className="flex items-center gap-1.5">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Nueva categoría…"
                className="w-36 rounded-full border border-yaya-wine/15 bg-yaya-white px-3 py-1.5 text-xs outline-none focus:border-yaya-wine"
              />
              <button
                type="submit"
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                +
              </button>
            </form>
          </section>
        )}

        {/* Buscador + Botón Nueva Joya */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-yaya-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, material o categoría…"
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
                : "Sin resultados para tu búsqueda"}
            </p>
            <p className="mt-1 text-xs text-yaya-muted">
              Toca &ldquo;Nueva joya&rdquo; para sacar una foto y publicarla en segundos.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((product) => {
              const thumb = product.images[0]?.url;
              return (
                <article
                  key={product.id}
                  className="flex items-center gap-3 rounded-3xl bg-yaya-surface p-3 sm:gap-4 sm:p-4"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-yaya-white">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-yaya-muted">
                        Sin foto
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-serif text-lg font-medium">
                        {product.name}
                      </h3>
                      {product.is_featured && (
                        <Badge variant="accent">Portada</Badge>
                      )}
                    </div>
                    <p className="text-xs text-yaya-muted">
                      {product.category?.name ?? "Sin categoría"} · {product.material}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold">
                      {formatCLP(product.price_clp)}
                    </p>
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
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(product);
                          setModalOpen(true);
                        }}
                        aria-label={`Editar ${product.name}`}
                        className={buttonStyles({ variant: "icon", size: "icon-sm" })}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product)}
                        aria-label={`Eliminar ${product.name}`}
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
        )}
      </main>

      {modalOpen && (
        <ProductFormModal
          categories={categories}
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
    </div>
  );
}
