"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { Images, Loader2, Sparkles, Trash2, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiCategory, ApiProduct } from "@/lib/apiTypes";
import { CATEGORY_SKU_PREFIX, MATERIAL_PRESETS } from "@/lib/catalogConstants";
import { formatClpInput, parseClpInput } from "@/lib/format";
import { uploadProductImage } from "@/lib/uploadMedia";

interface BulkUploadModalProps {
  categories: ApiCategory[];
  existingSkus: string[];
  onClose: () => void;
  onCreatedMany: (created: ApiProduct[]) => void;
}

interface DraftRow {
  localId: string;
  url: string;
  public_id: string;
  sku: string;
  name: string;
  priceClp: string;
  categoryId: number;
  material: string;
  description: string;
  generatingAi: boolean;
}

function cleanFileNameToTitle(filename: string): string {
  return filename
    .replace(/\.[^/.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function BulkUploadModal({
  categories,
  existingSkus,
  onClose,
  onCreatedMany,
}: BulkUploadModalProps) {
  const toast = useToast();
  const [defaultCategoryId, setDefaultCategoryId] = useState<number>(
    categories[0]?.id ?? 0
  );
  const [defaultMaterial, setDefaultMaterial] = useState<string>(
    MATERIAL_PRESETS[0]
  );
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [uploadingStatus, setUploadingStatus] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  function nextAvailableSku(catId: number, usedSet: Set<string>): string {
    const slug = categories.find((c) => c.id === catId)?.slug;
    const prefix = (slug && CATEGORY_SKU_PREFIX[slug]) || "JY";
    let num = 1;
    while (usedSet.has(`${prefix}${String(num).padStart(3, "0")}`)) {
      num += 1;
    }
    const candidate = `${prefix}${String(num).padStart(3, "0")}`;
    usedSet.add(candidate);
    return candidate;
  }

  async function handleFilesSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    const usedSkus = new Set([
      ...existingSkus.map((s) => s.toUpperCase()),
      ...rows.map((r) => r.sku.toUpperCase()),
    ]);
    const targetCatId = defaultCategoryId || categories[0]?.id || 0;

    const uploadedRows: DraftRow[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      setUploadingStatus(`Optimizando y subiendo ${i + 1} de ${files.length}…`);
      try {
        const asset = await uploadProductImage(file);
        uploadedRows.push({
          localId: `${Date.now()}-${i}-${Math.random()}`,
          url: asset.url,
          public_id: asset.public_id,
          sku: nextAvailableSku(targetCatId, usedSkus),
          name: cleanFileNameToTitle(file.name) || `Joya ${i + 1}`,
          priceClp: "",
          categoryId: targetCatId,
          material: defaultMaterial,
          description: "",
          generatingAi: false,
        });
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : `Error subiendo ${file.name}`
        );
      }
    }

    setUploadingStatus(null);
    if (uploadedRows.length > 0) {
      setRows((prev) => [...prev, ...uploadedRows]);
      toast.success(`${uploadedRows.length} fotos listas para completar`);
    }
  }

  function updateRow(localId: string, patch: Partial<DraftRow>) {
    setRows((prev) =>
      prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row))
    );
  }

  function applyDefaultsToAll() {
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        categoryId: defaultCategoryId,
        material: defaultMaterial,
      }))
    );
    toast.info("Categoría y material aplicados a todas las filas");
  }

  async function handleGenerateRowAi(row: DraftRow) {
    if (row.name.trim().length < 2) {
      toast.error("Escribe el nombre antes de generar con IA");
      return;
    }
    updateRow(row.localId, { generatingAi: true });
    try {
      const cat = categories.find((c) => c.id === row.categoryId);
      const res = await fetch("/api/v1/ai/describe-product", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: row.name.trim(),
          material: row.material,
          category_name: cat?.name ?? null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.detail ?? "No se pudo generar descripción con IA");
        return;
      }
      updateRow(row.localId, { description: data.description });
    } catch {
      toast.error("Error de red al conectar con Gemini IA");
    } finally {
      updateRow(row.localId, { generatingAi: false });
    }
  }

  async function handlePublishAll(event: FormEvent) {
    event.preventDefault();
    if (rows.length === 0) return;

    for (const row of rows) {
      const price = parseClpInput(row.priceClp);
      if (
        row.sku.trim().length < 2 ||
        !row.name.trim() ||
        !row.categoryId ||
        price <= 0
      ) {
        toast.error(
          `Revisa SKU, nombre, categoría y precio de "${row.name || "una fila"}"`
        );
        return;
      }
    }

    setSavingAll(true);
    const createdProducts: ApiProduct[] = [];
    const remainingRows: DraftRow[] = [];

    for (const row of rows) {
      try {
        const res = await fetch("/api/v1/products", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category_id: row.categoryId,
            sku: row.sku.trim().toUpperCase(),
            name: row.name.trim(),
            description: row.description.trim() || null,
            price_clp: parseClpInput(row.priceClp),
            material: row.material.trim(),
            stock: 1,
            is_available: true,
            is_featured: false,
            needs_review: false,
            images: [{ url: row.url, public_id: row.public_id, position: 0 }],
          }),
        });
        if (res.ok) {
          createdProducts.push((await res.json()) as ApiProduct);
        } else {
          remainingRows.push(row);
        }
      } catch {
        remainingRows.push(row);
      }
    }

    setSavingAll(false);
    if (createdProducts.length > 0) {
      onCreatedMany(createdProducts);
      toast.success(`${createdProducts.length} joyas publicadas`);
    }
    if (remainingRows.length > 0) {
      setRows(remainingRows);
      toast.error(
        `${remainingRows.length} joyas no se pudieron guardar (revisa si hay SKU repetido)`
      );
    } else {
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carga masiva de joyas"
      className="fixed inset-0 z-50 flex items-end justify-center bg-yaya-wine/40 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-4xl bg-yaya-bg text-yaya-wine shadow-2xl sm:rounded-4xl">
        <div className="flex items-center justify-between border-b border-yaya-wine/10 px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl font-medium">
              Carga rápida desde carpeta
            </h2>
            <p className="text-xs text-yaya-muted">
              Selecciona varias fotos a la vez; se comprimen a WebP automáticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className={buttonStyles({ variant: "surface", size: "icon-sm" })}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handlePublishAll}
          className="flex-1 space-y-4 overflow-y-auto p-6"
        >
          {/* Valores por defecto para aplicar en lote */}
          <div className="flex flex-wrap items-end gap-3 rounded-3xl bg-yaya-surface p-4">
            <div className="min-w-[140px] flex-1">
              <label className="mb-1 block text-[11px] font-medium">
                Categoría base
              </label>
              <select
                value={defaultCategoryId}
                onChange={(e) => setDefaultCategoryId(Number(e.target.value))}
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3 py-2 text-xs outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[160px] flex-1">
              <label className="mb-1 block text-[11px] font-medium">
                Material / Especificación base
              </label>
              <select
                value={defaultMaterial}
                onChange={(e) => setDefaultMaterial(e.target.value)}
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-3 py-2 text-xs outline-none"
              >
                {MATERIAL_PRESETS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {rows.length > 0 && (
              <button
                type="button"
                onClick={applyDefaultsToAll}
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                Aplicar a todas
              </button>
            )}
          </div>

          {/* Selector múltiple de fotos */}
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-yaya-wine/30 bg-yaya-surface/70 px-4 py-6 text-center transition-colors hover:bg-yaya-surface">
            {uploadingStatus ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-yaya-accent" />
                <span className="text-xs font-medium">{uploadingStatus}</span>
              </>
            ) : (
              <>
                <Images className="h-6 w-6 text-yaya-accent" />
                <span className="text-xs font-medium">
                  Toca para elegir varias fotos de tu carpeta o Drive
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploadingStatus !== null}
              onChange={handleFilesSelect}
              className="sr-only"
            />
          </label>

          {/* Filas editables */}
          <div className="space-y-3">
            {rows.map((row) => (
              <div
                key={row.localId}
                className="flex flex-col gap-3 rounded-3xl bg-yaya-surface p-3.5 sm:flex-row"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={row.url}
                  alt={row.name}
                  className="h-20 w-20 shrink-0 rounded-2xl bg-yaya-white object-contain p-1"
                />

                <div className="flex-1 space-y-2">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <input
                      type="text"
                      required
                      value={row.sku}
                      onChange={(e) =>
                        updateRow(row.localId, {
                          sku: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="SKU *"
                      className="rounded-xl border border-yaya-wine/15 bg-yaya-white px-3 py-2 text-xs font-semibold uppercase outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={row.name}
                      onChange={(e) =>
                        updateRow(row.localId, { name: e.target.value })
                      }
                      placeholder="Nombre *"
                      className="col-span-1 rounded-xl border border-yaya-wine/15 bg-yaya-white px-3 py-2 text-xs outline-none sm:col-span-2"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={row.priceClp}
                      onChange={(e) =>
                        updateRow(row.localId, {
                          priceClp: formatClpInput(e.target.value),
                        })
                      }
                      placeholder="12.990 *"
                      className="rounded-xl border border-yaya-wine/15 bg-yaya-white px-3 py-2 text-xs tabular-nums outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={row.categoryId}
                      onChange={(e) =>
                        updateRow(row.localId, {
                          categoryId: Number(e.target.value),
                        })
                      }
                      className="rounded-xl border border-yaya-wine/15 bg-yaya-white px-3 py-1.5 text-xs outline-none"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={row.material}
                      onChange={(e) =>
                        updateRow(row.localId, { material: e.target.value })
                      }
                      className="rounded-xl border border-yaya-wine/15 bg-yaya-white px-3 py-1.5 text-xs outline-none"
                    >
                      {MATERIAL_PRESETS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) =>
                        updateRow(row.localId, { description: e.target.value })
                      }
                      placeholder="Descripción opcional…"
                      className="flex-1 rounded-xl border border-yaya-wine/15 bg-yaya-white px-3 py-1.5 text-xs outline-none"
                    />
                    <button
                      type="button"
                      disabled={row.generatingAi}
                      onClick={() => handleGenerateRowAi(row)}
                      title="Generar descripción con IA"
                      className="inline-flex items-center gap-1 rounded-full bg-yaya-white px-2.5 py-1.5 text-[11px] font-medium text-yaya-wine hover:bg-yaya-accent/15"
                    >
                      {row.generatingAi ? (
                        <Loader2 className="h-3 w-3 animate-spin text-yaya-accent" />
                      ) : (
                        <Sparkles className="h-3 w-3 text-yaya-accent" />
                      )}
                      <span>IA</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRows((prev) =>
                          prev.filter((r) => r.localId !== row.localId)
                        )
                      }
                      aria-label="Quitar fila"
                      className="rounded-full p-1.5 text-yaya-muted hover:text-yaya-accent"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {rows.length > 0 && (
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className={buttonStyles({
                  variant: "surface",
                  size: "lg",
                  className: "flex-1",
                })}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingAll || uploadingStatus !== null}
                className={buttonStyles({
                  variant: "primary",
                  size: "lg",
                  className: "flex-1 disabled:opacity-60",
                })}
              >
                {savingAll
                  ? "Publicando…"
                  : `Publicar ${rows.length} ${rows.length === 1 ? "joya" : "joyas"}`}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
