"use client";

import { AlertTriangle, X } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Modal de confirmación reutilizable con la estética de Accesorios Yaya.
 * Reemplaza a window.confirm() en toda la aplicación.
 */
export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-[65] flex items-center justify-center bg-yaya-wine/40 p-4 backdrop-blur-sm"
    >
      <div className="yaya-filter-enter w-full max-w-sm rounded-4xl bg-yaya-bg p-6 text-yaya-wine shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yaya-accent/15 text-yaya-accent">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Cerrar"
            className={buttonStyles({ variant: "surface", size: "icon-sm" })}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3
          id="confirm-modal-title"
          className="mt-4 font-serif text-2xl font-medium"
        >
          {title}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-yaya-muted">
          {description}
        </p>

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className={buttonStyles({
              variant: "surface",
              size: "md",
              className: "flex-1",
            })}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={buttonStyles({
              variant: "primary",
              size: "md",
              className: "flex-1 disabled:opacity-60",
            })}
          >
            {loading ? "Procesando…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
