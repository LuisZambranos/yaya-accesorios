"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Send } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiError, apiFetchJson } from "@/lib/apiClient";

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

export function PushNotificationsCard({
  variant = "admin",
}: {
  variant?: "admin" | "customer";
}) {
  const toast = useToast();
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [vapidEnabled, setVapidEnabled] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [isIosNotStandalone, setIsIosNotStandalone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      if (typeof window === "undefined") return;

      const hasSupport =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;
      setSupported(hasSupport);

      const ua = window.navigator.userAgent;
      const isIos = /iPad|iPhone|iPod/.test(ua);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        // @ts-expect-error propiedad de iOS Safari
        window.navigator.standalone === true;
      setIsIosNotStandalone(isIos && !standalone);

      if (hasSupport) {
        setPermission(Notification.permission);
      }

      try {
        const keyRes = await apiFetchJson<{
          enabled: boolean;
          public_key: string | null;
        }>("/api/v1/push/vapid-public-key", { cache: "no-store" });
        if (active) {
          setVapidEnabled(keyRes.enabled);
          setPublicKey(keyRes.public_key);
        }

        if (hasSupport) {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          if (active) {
            setSubscribed(Boolean(sub));
          }
        }
      } catch {
        // Ignora si no hay soporte o servidor aún sin claves
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubscribe() {
    if (!supported || !publicKey) return;
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        toast.error("Permiso de notificaciones denegado en el navegador");
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const subJson = sub.toJSON();
      await apiFetchJson("/api/v1/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: {
            p256dh: subJson.keys?.p256dh ?? "",
            auth: subJson.keys?.auth ?? "",
          },
        }),
      });

      setSubscribed(true);
      toast.success("Notificaciones activadas en este dispositivo");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.detail
          : "No se pudieron activar las notificaciones"
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleUnsubscribe() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await apiFetchJson("/api/v1/push/unsubscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setSubscribed(false);
      toast.info("Notificaciones desactivadas en este dispositivo");
    } catch {
      toast.error("No se pudieron desactivar");
    } finally {
      setBusy(false);
    }
  }

  async function handleTestPush() {
    setBusy(true);
    try {
      const res = await apiFetchJson<{ sent: number }>("/api/v1/push/test", {
        method: "POST",
      });
      if (res.sent > 0) {
        toast.success("Notificación de prueba enviada");
      } else {
        toast.error("No se pudo entregar la notificación de prueba");
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.detail : "Error enviando prueba"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-3xl border border-yaya-wine/10 bg-yaya-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-medium">
            {variant === "admin"
              ? "Notificaciones Push en este dispositivo"
              : "Alertas de mis pedidos"}
          </h2>
          <p className="mt-1 text-xs text-yaya-muted">
            {variant === "admin"
              ? "Recibe una alerta instantánea en tu celular o computador cada vez que ingrese una solicitud nueva."
              : "Recibe una notificación en este dispositivo cuando confirmemos tus joyas o estén listas para entrega."}
          </p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
            subscribed
              ? "bg-emerald-600/15 text-emerald-700"
              : "bg-yaya-surface text-yaya-muted"
          }`}
        >
          {subscribed ? (
            <BellRing className="h-5 w-5" />
          ) : (
            <Bell className="h-5 w-5" />
          )}
        </span>
      </div>

      {loading ? (
        <p className="mt-4 text-xs text-yaya-muted">
          Verificando estado del dispositivo…
        </p>
      ) : isIosNotStandalone ? (
        <p className="mt-4 rounded-2xl border border-yaya-gold/40 bg-yaya-gold/10 px-4 py-3 text-xs text-yaya-wine">
          En iPhone / iPad debes instalar primero la app con{" "}
          <strong>Compartir → Agregar a inicio</strong> y abrirla desde tu
          pantalla de inicio para activar notificaciones.
        </p>
      ) : !supported ? (
        <p className="mt-4 rounded-2xl bg-yaya-surface px-4 py-3 text-xs text-yaya-muted">
          Este navegador no soporta notificaciones Web Push.
        </p>
      ) : !vapidEnabled ? (
        <p className="mt-4 rounded-2xl border border-yaya-gold/40 bg-yaya-gold/10 px-4 py-3 text-xs text-yaya-wine">
          Falta configurar <code>VAPID_PUBLIC_KEY</code> y{" "}
          <code>VAPID_PRIVATE_KEY</code> en el entorno del servidor.
        </p>
      ) : permission === "denied" ? (
        <p className="mt-4 rounded-2xl bg-yaya-accent/10 px-4 py-3 text-xs font-medium text-yaya-accent">
          Las notificaciones están bloqueadas en este navegador. Habilítalas en
          los permisos del sitio (candado junto a la URL).
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {!subscribed ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleSubscribe}
              className={buttonStyles({ variant: "primary", size: "md" })}
            >
              <Bell className="h-4 w-4" />
              <span>
                {busy
                  ? "Activando…"
                  : "Activar notificaciones en este dispositivo"}
              </span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleTestPush}
                className={buttonStyles({ variant: "primary", size: "md" })}
              >
                <Send className="h-4 w-4" />
                <span>Enviar notificación de prueba</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleUnsubscribe}
                className={buttonStyles({ variant: "surface", size: "md" })}
              >
                <BellOff className="h-4 w-4" />
                <span>Desactivar</span>
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
