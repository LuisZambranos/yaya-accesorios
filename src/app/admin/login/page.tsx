"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, Sparkles } from "lucide-react";
import { buttonStyles } from "@/components/ui/Button";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.detail ?? "No se pudo iniciar sesión");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-yaya-bg px-5 py-10 text-yaya-wine">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="yaya-transition mb-6 inline-flex items-center gap-2 text-xs font-medium text-yaya-muted hover:text-yaya-wine"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Volver a la tienda</span>
        </Link>

        <div className="rounded-4xl bg-yaya-surface p-7 md:p-8">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-yaya-gold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Panel Privado</span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-medium text-yaya-wine">
            Accesorios <span className="italic text-yaya-accent">Yaya</span>
          </h1>
          <p className="mt-1 text-xs text-yaya-muted">
            Ingresa con tu cuenta de administración para subir o editar joyas.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium text-yaya-wine"
              >
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yaya.cl"
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm text-yaya-wine outline-none transition-colors focus:border-yaya-wine"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium text-yaya-wine"
              >
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm text-yaya-wine outline-none transition-colors focus:border-yaya-wine"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-2xl bg-yaya-accent/10 px-4 py-2.5 text-xs font-medium text-yaya-accent"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className={buttonStyles({
                variant: "primary",
                size: "lg",
                className: "w-full disabled:opacity-60",
              })}
            >
              <Lock className="h-4 w-4" />
              <span>{loading ? "Ingresando…" : "Entrar al panel"}</span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
