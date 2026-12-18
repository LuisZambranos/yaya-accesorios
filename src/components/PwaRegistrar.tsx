"use client";

import { useEffect } from "react";

/**
 * Registra el Service Worker (/sw.js) para habilitar PWA instalable
 * y recepción de notificaciones Web Push.
 */
export function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch((err) => {
        console.warn("[PWA] No se pudo registrar sw.js:", err);
      });
  }, []);

  return null;
}
