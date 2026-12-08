"use client";

import { useEffect, useState } from "react";

type HealthState =
  | { status: "loading" }
  | { status: "ok"; database: string; environment: string }
  | { status: "error"; detail: string };

/**
 * Indicador discreto de conectividad con el backend FastAPI (/api/v1/health).
 * Útil durante el Bloque 1 para verificar en vivo el despliegue Vercel + Neon.
 */
export function HealthStatusPill() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function checkHealth() {
      try {
        const res = await fetch("/api/v1/health", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;

        if (res.ok && data.status === "ok") {
          setHealth({
            status: "ok",
            database: data.database ?? "connected",
            environment: data.environment ?? "local",
          });
        } else {
          setHealth({
            status: "error",
            detail: data.detail ?? `HTTP ${res.status}`,
          });
        }
      } catch {
        if (!cancelled) {
          setHealth({
            status: "error",
            detail: "Backend no disponible aún",
          });
        }
      }
    }

    checkHealth();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-yaya-white/90 px-4 py-2 text-xs text-yaya-muted backdrop-blur-sm">
      <span
        className={`h-2 w-2 rounded-full ${
          health.status === "ok"
            ? "bg-emerald-500"
            : health.status === "loading"
              ? "animate-pulse bg-yaya-gold"
              : "bg-yaya-accent"
        }`}
      />
      {health.status === "loading" && <span>Verificando API y base de datos…</span>}
      {health.status === "ok" && (
        <span>
          API conectada · PostgreSQL ({health.database})
        </span>
      )}
      {health.status === "error" && (
        <span>API en espera ({health.detail})</span>
      )}
    </div>
  );
}
