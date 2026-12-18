"use client";

import { useEffect, useRef } from "react";
import { apiFetchJson } from "@/lib/apiClient";

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer;
}

/**
 * Sincroniza y renueva silenciosamente la suscripción Web Push cada vez que
 * el administrador entra al panel (si el permiso del navegador ya es "granted").
 * Evita pérdida de notificaciones por borrado de caché o rotación de token.
 */
export function AdminPushSync({ isAdmin }: { isAdmin: boolean }) {
  const syncedRef = useRef(false);

  useEffect(() => {
    if (!isAdmin || syncedRef.current) return;
    if (typeof window === "undefined") return;
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      return;
    }
    if (Notification.permission !== "granted") {
      return;
    }

    syncedRef.current = true;

    (async () => {
      try {
        const keyRes = await apiFetchJson<{
          enabled: boolean;
          public_key: string | null;
        }>("/api/v1/push/vapid-public-key", { cache: "no-store" });
        if (!keyRes.enabled || !keyRes.public_key) return;

        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();

        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(keyRes.public_key),
          });
        }

        const subJson = sub.toJSON();
        if (!sub.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
          return;
        }

        await apiFetchJson("/api/v1/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: sub.endpoint,
            keys: {
              p256dh: subJson.keys.p256dh,
              auth: subJson.keys.auth,
            },
          }),
        });
      } catch {
        // Silencioso: no interrumpe el uso normal del panel admin
      }
    })();
  }, [isAdmin]);

  return null;
}
