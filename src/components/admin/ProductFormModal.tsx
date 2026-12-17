"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { Camera, Loader2, Sparkles, Trash2, Wand2, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/apiClient";
import { ApiCategory, ApiProduct, AvailabilityMode } from "@/lib/apiTypes";
import {
  CATEGORY_SKU_PREFIX,
  MATERIAL_PRESETS,
  MEASURE_PRESETS,
} from "@/lib/catalogConstants";
import { formatClpInput, parseClpInput } from "@/lib/format";
import { UploadedImageAsset, uploadProductImage } from "@/lib/uploadMedia";

interface ProductFormModalProps {
  categories: ApiCategory[];
  existingSkus: string[];
  initialProduct?: ApiProduct | null;
  onClose: () => void;
  onSaved: (saved: ApiProduct) => void;
}

function suggestNextSku(categorySlug: string | undefined, existingSkus: string[]): string {
  const prefix = (categorySlug && CATEGORY_SKU_PREFIX[categorySlug]) || "JY";
  const used = new Set(existingSkus.map((s) => s.toUpperCase()));
  let maxNum = 0;
  const regex = new RegExp(`^${prefix}0*(\\d+)$`, "i");
  for (const s of used) {
    const match = s.match(regex);
    if (match) {
      maxNum = Math.max(maxNum, Number(match[1]));
    }
  }
  let next = maxNum + 1;
  while (used.has(`${prefix}${String(next).padStart(3, "0")}`)) {
    next += 1;
  }
  return `${prefix}${String(next).padStart(3, "0")}`;
}

export function ProductFormModal({
  categories,
  existingSkus,
  initialProduct,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const isEditing = Boolean(initialProduct);
  const initialCatId = initialProduct?.category_id ?? categories[0]?.id ?? 0;
  const initialCatSlug = categories.find((c) => c.id === initialCatId)?.slug;

  const [sku, setSku] = useState(
    initialProduct?.sku ?? suggestNextSku(initialCatSlug, existingSkus)
  );
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [priceClp, setPriceClp] = useState(
    initialProduct ? formatClpInput(String(initialProduct.price_clp)) : ""
  );
  const [categoryId, setCategoryId] = useState<number>(initialCatId);
  const [material, setMaterial] = useState<string>(
    initialProduct?.material ?? MATERIAL_PRESETS[0]
  );
  const [measureOrFit, setMeasureOrFit] = useState<string>(
    initialProduct?.measure_or_fit ?? ""
  );
  const [stock, setStock] = useState(
    initialProduct ? String(initialProduct.stock) : "1"
  );
  const [availabilityMode, setAvailabilityMode] = useState<AvailabilityMode>(
    initialProduct?.availability_mode ??
      (initialProduct?.is_available === false ? "out_of_stock" : "in_stock")
  );
  const [leadTimeNote, setLeadTimeNote] = useState(
    initialProduct?.lead_time_note ?? ""
  );
  const [supplierName, setSupplierName] = useState(
    initialProduct?.supplier_name ?? ""
  );
  const [supplierSku, setSupplierSku] = useState(
    initialProduct?.supplier_sku ?? ""
  );
  const [supplierUrl, setSupplierUrl] = useState(
    initialProduct?.supplier_url ?? ""
  );
  const [supplierNote, setSupplierNote] = useState(
    initialProduct?.supplier_note ?? ""
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [isFeatured, setIsFeatured] = useState(
    initialProduct?.is_featured ?? false
  );
  // Si abre a editar una joya de carga inicial, por defecto al guardar pasa a revisada
  const [needsReview, setNeedsReview] = useState<boolean>(false);
  const [images, setImages] = useState<UploadedImageAsset[]>(
    initialProduct?.images.map((img) => ({
      url: img.url,
      public_id: img.public_id,
    })) ?? []
  );

  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  async function handleGenerateDescription() {
    if (name.trim().length < 2) {
      setError("Escribe primero el nombre de la joya para generar la descripción.");
      return;
    }

    setError(null);
    setGeneratingAi(true);
    try {
      const cat = categories.find((c) => c.id === categoryId);
      const res = await fetch("/api/v1/ai/describe-product", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          material: material.trim() || MATERIAL_PRESETS[0],
          category_name: cat?.name ?? null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.detail ?? `Error IA (HTTP ${res.status})`;
        setError(msg);
        toast.error(msg);
        return;
      }

      setDescription(data.description);
      toast.success("Descripción generada con Gemini IA");
    } catch {
      setError("Error de red al generar descripción con IA.");
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setUploadProgress(1);
    try {
      const uploaded = await uploadProductImage(file, (pct) => {
        setUploadProgress(pct);
      });
      setImages((prev) => [...prev, uploaded]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo subir la imagen."
      );
    } finally {
      setUploadProgress(null);
    }
  }

  function removeImage(publicId: string) {
    setImages((prev) => prev.filter((img) => img.public_id !== publicId));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const cleanedSku = sku.trim().toUpperCase();
    const parsedPrice = parseClpInput(priceClp);
    const parsedStock = Math.max(0, Math.round(Number(stock || "0")));

    if (cleanedSku.length < 2) {
      setError("El código SKU es obligatorio (ej. CO195, PU010, AR050).");
      return;
    }
    if (!categoryId) {
      setError("Crea o selecciona una categoría primero.");
      return;
    }
    if (parsedPrice <= 0) {
      setError("Ingresa un precio válido en CLP (mayor a 0).");
      return;
    }
    if (availabilityMode === "in_stock" && parsedStock <= 0) {
      setError(
        "Si está 'En stock físico', ingresa al menos 1 unidad (o cámbialo a 'Bajo pedido')."
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category_id: categoryId,
        sku: cleanedSku,
        name: name.trim(),
        description: description.trim() || null,
        price_clp: parsedPrice,
        material: material.trim(),
        measure_or_fit: measureOrFit.trim() || null,
        stock: parsedStock,
        availability_mode: availabilityMode,
        lead_time_note: leadTimeNote.trim() || null,
        supplier_name: supplierName.trim() || null,
        supplier_sku: supplierSku.trim() || null,
        supplier_url: supplierUrl.trim() || null,
        supplier_note: supplierNote.trim() || null,
        is_available: availabilityMode !== "out_of_stock",
        is_featured: isFeatured,
        needs_review: needsReview,
        images: images.map((img, idx) => ({
          url: img.url,
          public_id: img.public_id,
          position: idx,
        })),
      };

      const url = isEditing
        ? `/api/v1/products/${initialProduct!.id}`
        : "/api/v1/products";
      const method = isEditing ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.detail ?? "Error guardando el producto.");
        return;
      }

      const saved = (await res.json()) as ApiProduct;
      onSaved(saved);
    } catch {
      setError("Error de conexión al guardar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Editar joya" : "Nueva joya"}
      className="fixed inset-0 z-50 flex items-end justify-center bg-yaya-wine/40 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-4xl bg-yaya-bg p-6 text-yaya-wine shadow-2xl sm:rounded-4xl">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium">
            {isEditing ? "Editar joya" : "Nueva joya"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className={buttonStyles({ variant: "surface", size: "icon-sm" })}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {initialProduct?.needs_review && (
          <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-yaya-gold/40 bg-yaya-gold/10 px-3.5 py-2.5 text-xs text-yaya-wine">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-yaya-accent" />
            <span>
              Cargada automáticamente del catálogo. Confirma stock o foto y al
              guardar quedará marcada como <strong>revisada</strong>.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Subida rápida de foto desde cámara o galería */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-yaya-wine">
              Fotos (se optimizan a WebP automáticamente)
            </span>

            <div className="flex flex-wrap items-center gap-3">
              {images.map((img, idx) => (
                <div
                  key={img.public_id}
                  className="relative h-20 w-20 overflow-hidden rounded-2xl border border-yaya-wine/10 bg-yaya-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={`Foto ${idx + 1}`}
                    className="h-full w-full object-contain p-1"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(img.public_id)}
                    aria-label="Quitar foto"
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-yaya-wine/85 text-yaya-white"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}

              <label className="flex h-20 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-yaya-wine/30 bg-yaya-surface text-xs font-medium text-yaya-wine transition-colors hover:bg-yaya-white">
                {uploadProgress !== null ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-yaya-accent" />
                    <span>{uploadProgress}%</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-5 w-5 text-yaya-accent" />
                    <span>Subir foto</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadProgress !== null}
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            {uploadProgress !== null && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-yaya-surface">
                <div
                  className="h-full rounded-full bg-yaya-accent transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>

          {/* Categoría + Código SKU obligatorio */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-category" className="mb-1 block text-xs font-medium">
                Categoría
              </label>
              <select
                id="prod-category"
                value={categoryId}
                onChange={(e) => {
                  const nextCatId = Number(e.target.value);
                  setCategoryId(nextCatId);
                  if (!isEditing) {
                    const nextSlug = categories.find((c) => c.id === nextCatId)?.slug;
                    setSku(suggestNextSku(nextSlug, existingSkus));
                  }
                }}
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm outline-none focus:border-yaya-wine"
              >
                {categories.length === 0 && (
                  <option value={0}>Sin categorías aún</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="prod-sku" className="text-xs font-medium">
                  Código SKU *
                </label>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      const slug = categories.find((c) => c.id === categoryId)?.slug;
                      setSku(suggestNextSku(slug, existingSkus));
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-yaya-accent hover:underline"
                  >
                    <Wand2 className="h-3 w-3" />
                    <span>Sugerir</span>
                  </button>
                )}
              </div>
              <input
                id="prod-sku"
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="Ej. CO195-3"
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm font-semibold uppercase tracking-wide outline-none focus:border-yaya-wine"
              />
            </div>
          </div>

          {/* Nombre */}
          <div>
            <label htmlFor="prod-name" className="mb-1 block text-xs font-medium">
              Nombre de la joya *
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Collar Cadena Tejido Chino con Cruz"
              className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm outline-none focus:border-yaya-wine"
            />
          </div>

          {/* Precio CLP + Cantidad (Stock) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-price" className="mb-1 block text-xs font-medium">
                Precio (CLP) *
              </label>
              <input
                id="prod-price"
                type="text"
                inputMode="numeric"
                required
                value={priceClp}
                onChange={(e) => setPriceClp(formatClpInput(e.target.value))}
                placeholder="15.000"
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm tabular-nums outline-none focus:border-yaya-wine"
              />
            </div>

            <div>
              <label htmlFor="prod-stock" className="mb-1 block text-xs font-medium">
                Cantidad disponible (Stock) *
              </label>
              <input
                id="prod-stock"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm outline-none focus:border-yaya-wine"
              />
            </div>
          </div>

          {/* Material / Especificación real del catálogo */}
          <div>
            <label htmlFor="prod-material" className="mb-1.5 block text-xs font-medium">
              Material / Especificación *
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {MATERIAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMaterial(preset)}
                  className={buttonStyles({
                    variant: material === preset ? "primary" : "surface",
                    size: "sm",
                    className: "px-3 py-1.5 text-[11px]",
                  })}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="prod-material"
              type="text"
              required
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
            />
          </div>

          {/* Medida / Ajuste real del catálogo (opcional) */}
          <div>
            <label htmlFor="prod-measure" className="mb-1.5 block text-xs font-medium">
              Medida o Ajuste (opcional: largo cadena, mm o talla anillo)
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {MEASURE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setMeasureOrFit((curr) => (curr === preset ? "" : preset))
                  }
                  className={buttonStyles({
                    variant: measureOrFit === preset ? "primary" : "surface",
                    size: "sm",
                    className: "px-2.5 py-1 text-[11px]",
                  })}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="prod-measure"
              type="text"
              value={measureOrFit}
              onChange={(e) => setMeasureOrFit(e.target.value)}
              placeholder="Ej. 45 cm, Ajustable, 16 mm…"
              className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
            />
          </div>

          {/* Descripción opcional + Generar con IA */}
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="prod-desc" className="text-xs font-medium">
                Descripción (opcional)
              </label>
              <button
                type="button"
                disabled={generatingAi}
                onClick={handleGenerateDescription}
                className="inline-flex items-center gap-1 rounded-full bg-yaya-surface px-3 py-1 text-[11px] font-medium text-yaya-wine transition-colors hover:bg-yaya-accent/15 disabled:opacity-50"
              >
                {generatingAi ? (
                  <Loader2 className="h-3 w-3 animate-spin text-yaya-accent" />
                ) : (
                  <Sparkles className="h-3 w-3 text-yaya-accent" />
                )}
                <span>{generatingAi ? "Generando…" : "Generar con IA"}</span>
              </button>
            </div>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalles, brillo, cierre, etc."
              className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
            />
          </div>

          {/* Modo de disponibilidad (En stock / Bajo pedido / Agotado) */}
          <div className="space-y-3 rounded-3xl bg-yaya-surface/70 p-4">
            <span className="block text-xs font-semibold text-yaya-wine">
              Disponibilidad e Inventario
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "in_stock", label: "En stock" },
                  { id: "on_demand", label: "Bajo pedido" },
                  { id: "out_of_stock", label: "Agotado" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvailabilityMode(opt.id)}
                  className={`yaya-transition rounded-2xl px-2.5 py-2 text-xs font-semibold ${
                    availabilityMode === opt.id
                      ? "bg-yaya-wine text-yaya-white shadow-sm"
                      : "bg-yaya-white text-yaya-wine hover:bg-yaya-white/80"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {availabilityMode === "on_demand" && (
              <div>
                <label
                  htmlFor="prod-lead-time"
                  className="mb-1 block text-[11px] font-medium text-yaya-wine"
                >
                  Nota de plazo para el cliente (opcional)
                </label>
                <input
                  id="prod-lead-time"
                  type="text"
                  maxLength={120}
                  value={leadTimeNote}
                  onChange={(e) => setLeadTimeNote(e.target.value)}
                  placeholder="Ej. Confirmación con proveedor · entrega en 2-4 días"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2 text-xs outline-none focus:border-yaya-wine"
                />
              </div>
            )}

            <div className="space-y-2.5 border-t border-yaya-wine/10 pt-3">
              <span className="block text-[11px] font-semibold text-yaya-muted">
                Datos del proveedor (solo visibles en Admin)
              </span>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="prod-supplier-name"
                    className="mb-1 block text-[11px] font-medium text-yaya-wine"
                  >
                    Nombre proveedor
                  </label>
                  <input
                    id="prod-supplier-name"
                    type="text"
                    maxLength={120}
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="Ej. Joyería Mayorista"
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2 text-xs outline-none focus:border-yaya-wine"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prod-supplier-sku"
                    className="mb-1 block text-[11px] font-medium text-yaya-wine"
                  >
                    SKU en proveedor
                  </label>
                  <input
                    id="prod-supplier-sku"
                    type="text"
                    maxLength={80}
                    value={supplierSku}
                    onChange={(e) => setSupplierSku(e.target.value)}
                    placeholder="Ej. JOY-104"
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2 text-xs outline-none focus:border-yaya-wine"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-supplier-url"
                  className="mb-1 block text-[11px] font-medium text-yaya-wine"
                >
                  Link tienda proveedor (opcional)
                </label>
                <input
                  id="prod-supplier-url"
                  type="url"
                  maxLength={500}
                  value={supplierUrl}
                  onChange={(e) => setSupplierUrl(e.target.value)}
                  placeholder="https://tiendaproveedor.cl"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2 text-xs outline-none focus:border-yaya-wine"
                />
              </div>

              <div>
                <label
                  htmlFor="prod-supplier-note"
                  className="mb-1 block text-[11px] font-medium text-yaya-muted"
                >
                  Nota adicional (opcional)
                </label>
                <input
                  id="prod-supplier-note"
                  type="text"
                  maxLength={500}
                  value={supplierNote}
                  onChange={(e) => setSupplierNote(e.target.value)}
                  placeholder="Ej. Precio ref. $6.500 · Preguntar por Camila"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3.5 py-2 text-xs outline-none focus:border-yaya-wine"
                />
              </div>
            </div>
          </div>

          {/* Switches rápidos */}
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-yaya-accent"
              />
              <span>Destacado en portada</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={needsReview}
                onChange={(e) => setNeedsReview(e.target.checked)}
                className="h-4 w-4 accent-yaya-gold"
              />
              <span>Dejar marcada como pendiente de revisar</span>
            </label>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-yaya-accent/10 px-4 py-2.5 text-xs font-medium text-yaya-accent"
            >
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={buttonStyles({ variant: "surface", size: "lg", className: "flex-1" })}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || uploadProgress !== null}
              className={buttonStyles({
                variant: "primary",
                size: "lg",
                className: "flex-1 disabled:opacity-60",
              })}
            >
              {saving ? "Guardando…" : isEditing ? "Guardar cambios" : "Publicar joya"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
