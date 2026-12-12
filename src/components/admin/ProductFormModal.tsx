"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { Camera, Loader2, Sparkles, Trash2, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiCategory, ApiProduct } from "@/lib/apiTypes";
import { UploadedImageAsset, uploadProductImage } from "@/lib/uploadMedia";
import { formatClpInput, parseClpInput } from "@/lib/format";

interface ProductFormModalProps {
  categories: ApiCategory[];
  initialProduct?: ApiProduct | null;
  onClose: () => void;
  onSaved: (saved: ApiProduct) => void;
}

const MATERIAL_PRESETS = ["Baño de Oro 18k", "Plata 925"];

export function ProductFormModal({
  categories,
  initialProduct,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  const isEditing = Boolean(initialProduct);

  const [name, setName] = useState(initialProduct?.name ?? "");
  const [priceClp, setPriceClp] = useState(
    initialProduct ? formatClpInput(String(initialProduct.price_clp)) : ""
  );
  const [categoryId, setCategoryId] = useState<number>(
    initialProduct?.category_id ?? categories[0]?.id ?? 0
  );
  const [material, setMaterial] = useState(
    initialProduct?.material ?? MATERIAL_PRESETS[0]
  );
  const [stock, setStock] = useState(
    initialProduct ? String(initialProduct.stock) : "1"
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [isAvailable, setIsAvailable] = useState(
    initialProduct?.is_available ?? true
  );
  const [isFeatured, setIsFeatured] = useState(
    initialProduct?.is_featured ?? false
  );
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
          material: material.trim() || "Baño de Oro 18k",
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

    const parsedPrice = parseClpInput(priceClp);
    const parsedStock = Math.max(0, Math.round(Number(stock || "1")));

    if (!categoryId) {
      setError("Crea o selecciona una categoría primero.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Ingresa un precio válido en CLP (mayor a 0).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        category_id: categoryId,
        name: name.trim(),
        description: description.trim() || null,
        price_clp: parsedPrice,
        material: material.trim(),
        stock: parsedStock,
        is_available: isAvailable,
        is_featured: isFeatured,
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

      const res = await fetch(url, {
        method,
        credentials: "include",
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
                  className="relative h-20 w-20 overflow-hidden rounded-2xl bg-yaya-surface"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={`Foto ${idx + 1}`}
                    className="h-full w-full object-cover"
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

          {/* Nombre */}
          <div>
            <label htmlFor="prod-name" className="mb-1 block text-xs font-medium">
              Nombre de la joya
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Aros Chunky Orgánicos"
              className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm outline-none focus:border-yaya-wine"
            />
          </div>

          {/* Precio CLP + Stock */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-price" className="mb-1 block text-xs font-medium">
                Precio (CLP)
              </label>
              <input
                id="prod-price"
                type="text"
                inputMode="numeric"
                required
                value={priceClp}
                onChange={(e) => setPriceClp(formatClpInput(e.target.value))}
                placeholder="12.990"
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm tabular-nums outline-none focus:border-yaya-wine"
              />
            </div>

            <div>
              <label htmlFor="prod-stock" className="mb-1 block text-xs font-medium">
                Stock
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

          {/* Categoría */}
          <div>
            <label htmlFor="prod-category" className="mb-1 block text-xs font-medium">
              Categoría
            </label>
            <select
              id="prod-category"
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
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

          {/* Material con botones rápidos */}
          <div>
            <label htmlFor="prod-material" className="mb-1 block text-xs font-medium">
              Material
            </label>
            <div className="mb-2 flex flex-wrap gap-2">
              {MATERIAL_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMaterial(preset)}
                  className={buttonStyles({
                    variant: material === preset ? "primary" : "surface",
                    size: "sm",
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
              placeholder="Detalles, largo, cierre, etc."
              className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-2.5 text-sm outline-none focus:border-yaya-wine"
            />
          </div>

          {/* Switches rápidos */}
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 accent-yaya-wine"
              />
              <span>Disponible para la venta</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-yaya-accent"
              />
              <span>Destacado en portada</span>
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
