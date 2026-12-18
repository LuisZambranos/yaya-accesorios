"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  Compass,
  Download,
  PlusSquare,
  Share,
  Sparkles,
  X,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type PwaPreviewCase = "android" | "ios-safari" | "ios-inapp";

const SHOW_DELAY_MS = 2000;
const HIDDEN_PATHS = ["/checkout", "/login"];

function detectInAppBrowser(ua: string): boolean {
  return /Instagram|FBAN|FBAV|WhatsApp|BytedanceWebview|musical_ly|TikTok|Line/i.test(
    ua
  );
}

/**
 * Bottom sheet de instalación PWA (sin regla de 7 días):
 * - Android: 1 toque con beforeinstallprompt.
 * - iPhone Safari: despliega 3 pasos visuales.
 * - iPhone desde IG/WhatsApp: avisa abrir primero en Safari.
 * - En desarrollo escucha el evento "yaya-pwa-preview" para probar cada caso.
 */
export function PwaInstallSheet() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isInApp, setIsInApp] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [dismissedThisLoad, setDismissedThisLoad] = useState(false);
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [previewCase, setPreviewCase] = useState<PwaPreviewCase | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onPreview = (e: Event) => {
      const detail = (e as CustomEvent<PwaPreviewCase | null>).detail;
      setPreviewCase(detail);
      setShowIosSteps(detail === "ios-safari" || detail === "ios-inapp");
      if (detail) {
        setVisible(true);
      } else {
        setVisible(false);
      }
    };
    window.addEventListener("yaya-pwa-preview", onPreview);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error propiedad específica de iOS Safari
      window.navigator.standalone === true;
    if (standalone) {
      return () => window.removeEventListener("yaya-pwa-preview", onPreview);
    }

    const ua = window.navigator.userAgent;
    const iosDevice = /iPad|iPhone|iPod/.test(ua);
    setIsIos(iosDevice);
    setIsInApp(detectInAppBrowser(ua));

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    setReady(true);

    return () => {
      window.removeEventListener("yaya-pwa-preview", onPreview);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const canShowAuto =
    ready &&
    !dismissedThisLoad &&
    (deferredPrompt !== null || isIos) &&
    !HIDDEN_PATHS.some((p) => pathname?.startsWith(p));

  useEffect(() => {
    if (previewCase) return;
    if (!canShowAuto) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [canShowAuto, previewCase]);

  function handleClose() {
    setVisible(false);
    setPreviewCase(null);
    setShowIosSteps(false);
    setDismissedThisLoad(true);
  }

  const effectiveIsIos =
    previewCase === "ios-safari" || previewCase === "ios-inapp"
      ? true
      : previewCase === "android"
        ? false
        : isIos;

  const effectiveInApp =
    previewCase === "ios-inapp"
      ? true
      : previewCase === "ios-safari" || previewCase === "android"
        ? false
        : isInApp;

  async function handlePrimaryAction() {
    if (effectiveIsIos) {
      setShowIosSteps((prev) => !prev);
      return;
    }
    if (previewCase === "android") {
      handleClose();
      return;
    }
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setVisible(false);
        setDeferredPrompt(null);
      } else {
        handleClose();
      }
    } finally {
      setInstalling(false);
    }
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Instalar Accesorios Yaya"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center"
    >
      <div className="yaya-sheet-up pointer-events-auto w-full max-w-lg rounded-t-3xl border-t-2 border-yaya-gold/50 bg-yaya-wine px-5 pb-7 pt-3 text-yaya-white shadow-[0_-16px_44px_-10px_rgba(40,12,20,0.55)]">
        <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-yaya-white/30" />

        <div className="flex items-center gap-3.5">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-white shadow-md ring-2 ring-yaya-gold/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192.png?v=2"
              alt="Logo Accesorios Yaya"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-xl font-semibold leading-tight text-yaya-white">
              Instala Accesorios{" "}
              <span className="italic text-yaya-accent-soft">Yaya</span>
            </h2>
            <p className="mt-1 text-xs leading-snug text-yaya-white/80">
              Lleva el catálogo siempre contigo y entérate al instante de tus
              solicitudes.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar sugerencia"
            className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full bg-yaya-white/10 text-yaya-white/80 transition-colors hover:bg-yaya-white/20 hover:text-yaya-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 beneficios rápidos */}
        <ul className="mt-3.5 grid grid-cols-3 gap-1.5 text-center text-[10px] font-medium text-yaya-white/90">
          <li className="rounded-xl bg-yaya-white/10 px-2 py-1.5">
            <Sparkles className="mx-auto mb-0.5 h-3.5 w-3.5 text-yaya-gold" />
            Acceso en 1 toque
          </li>
          <li className="rounded-xl bg-yaya-white/10 px-2 py-1.5">
            <Download className="mx-auto mb-0.5 h-3.5 w-3.5 text-yaya-accent-soft" />
            Carga más rápido
          </li>
          <li className="rounded-xl bg-yaya-white/10 px-2 py-1.5">
            <CheckCircle2 className="mx-auto mb-0.5 h-3.5 w-3.5 text-emerald-400" />
            Sigue tus pedidos
          </li>
        </ul>

        {/* Guía paso a paso para iPhone (cuando se despliega o en preview iOS) */}
        {effectiveIsIos && showIosSteps && (
          <div className="mt-3.5 space-y-2 rounded-2xl bg-yaya-white/10 p-3.5 text-xs">
            {effectiveInApp && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3 py-2 text-[11px] text-amber-100">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  Estás dentro de Instagram o WhatsApp. Toca el menú y elige{" "}
                  <strong className="text-white">
                    &ldquo;Abrir en Safari&rdquo;
                  </strong>{" "}
                  para poder instalarla.
                </span>
              </div>
            )}

            <ol className="space-y-1.5 text-[11px] text-yaya-white/90">
              <li className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-accent text-[10px] font-bold text-white">
                  1
                </span>
                <Share className="h-3.5 w-3.5 shrink-0 text-yaya-gold" />
                <span>
                  Toca el botón <strong>Compartir</strong> en la barra inferior
                  de Safari.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-accent text-[10px] font-bold text-white">
                  2
                </span>
                <PlusSquare className="h-3.5 w-3.5 shrink-0 text-yaya-gold" />
                <span>
                  Desliza y selecciona <strong>&ldquo;Agregar a inicio&rdquo;</strong>.
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-yaya-accent text-[10px] font-bold text-white">
                  3
                </span>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>
                  Toca <strong>Agregar</strong> arriba a la derecha ¡y listo!
                </span>
              </li>
            </ol>
          </div>
        )}

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={handleClose}
            className="yaya-transition flex-1 rounded-full bg-yaya-white/12 px-4 py-3 text-xs font-semibold text-yaya-white/90 hover:bg-yaya-white/20"
          >
            Ahora no
          </button>
          <button
            type="button"
            disabled={installing}
            onClick={handlePrimaryAction}
            className="yaya-transition inline-flex flex-[1.5] items-center justify-center gap-2 rounded-full bg-yaya-accent px-5 py-3 text-xs font-semibold text-yaya-white shadow-lg hover:opacity-95 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>
              {installing
                ? "Instalando…"
                : effectiveIsIos
                  ? showIosSteps
                    ? "Ocultar pasos"
                    : "Ver cómo instalar"
                  : "Instalar nuestra app"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
