const CACHE_NAME = "yaya-static-v1";
const STATIC_ASSETS = [
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/favicon-yaya.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Nunca cachear endpoints de API ni rutas internas para mantener stock/pedidos frescos
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/api-internal/")) {
    return;
  }

  // Solo cache-first para íconos estáticos de /icons/
  if (url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req))
    );
  }
});

// ============================================================================
// Web Push Notifications (Fase 8)
// ============================================================================
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {
    title: "Accesorios Yaya",
    body: "Tienes una nueva notificación.",
    url: "/admin?tab=orders",
    tag: "yaya-order",
  };

  try {
    const parsed = event.data.json();
    data = { ...data, ...parsed };
  } catch {
    data.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag,
      renotify: true,
      vibrate: [180, 90, 180],
      data: { url: data.url || "/admin?tab=orders" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/admin?tab=orders";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        const isAdminTarget = targetUrl.includes("/admin");
        for (const client of clientList) {
          const matchesScope = isAdminTarget
            ? client.url.includes("/admin")
            : client.url.startsWith(self.location.origin);
          if (matchesScope && "focus" in client) {
            client.navigate(targetUrl);
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});

// Si el navegador rota la suscripción push en segundo plano, re-sincroniza con el backend
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.registration.pushManager
      .getSubscription()
      .then(async (sub) => {
        if (!sub) return;
        const json = sub.toJSON();
        await fetch("/api/v1/push/subscribe", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: sub.endpoint,
            keys: {
              p256dh: (json.keys && json.keys.p256dh) || "",
              auth: (json.keys && json.keys.auth) || "",
            },
          }),
        });
      })
      .catch(() => undefined)
  );
});
