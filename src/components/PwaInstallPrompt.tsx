"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Tarjeta discreta para instalar Accesorios Yaya como app en celular o PC.
 * - Android/Chrome/Edge: captura `beforeinstallprompt` y ofrece botón directo.
 * - iOS Safari: muestra guía rápida ("Compartir -> Agregar a inicio").
 */
export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error propiedad específica de iOS Safari
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    setIsIosSafari(isIos && isSafari && !standalone);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const installedHandler = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("appinstalled", installedHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  if (isStandalone) {
    return (
      <div className="flex items-center gap-3 rounded-3xl border border-yaya-wine/10 bg-yaya-surface/70 px-4 py-3 text-xs text-yaya-wine">
        <Smartphone className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>
          <strong>App instalada:</strong> estás usando Accesorios Yaya en modo
          aplicación.
        </span>
      </div>
    );
  }

  if (!deferredPrompt && !isIosSafari) {
    return null;
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } finally {
      setInstalling(false);
    }
  }

  return (
    <div className="flex flex-col justify-between gap-3 rounded-3xl border border-yaya-wine/15 bg-yaya-surface p-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-yaya-white text-yaya-accent shadow-sm">
          <Smartphone className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-serif text-lg font-medium leading-tight">
            Instala Accesorios Yaya en tu celular
          </h3>
          {isIosSafari ? (
            <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-yaya-muted">
              <span>En Safari toca</span>
              <Share className="inline h-3.5 w-3.5 text-yaya-wine" />
              <strong>Compartir</strong>
              <span>y luego</span>
              <strong>&ldquo;Agregar a inicio&rdquo;</strong>.
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-yaya-muted">
              Acceso directo en tu pantalla de inicio y mejor recepción de
              notificaciones.
            </p>
          )}
        </div>
      </div>

      {deferredPrompt && (
        <button
          type="button"
          disabled={installing}
          onClick={handleInstallClick}
          className={buttonStyles({
            variant: "primary",
            size: "md",
            className: "shrink-0",
          })}
        >
          <Download className="h-4 w-4" />
          <span>{installing ? "Instalando…" : "Instalar app"}</span>
        </button>
      )}
    </div>
  );
}
