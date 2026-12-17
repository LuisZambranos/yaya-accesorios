"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Lock, Sparkles, UserPlus } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { buttonStyles } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiError, apiFetchJson } from "@/lib/apiClient";
import { ApiUser } from "@/lib/apiTypes";
import { normalizePhoneCL } from "@/lib/phone";

type AuthMode = "login" | "register";

function getSafeNextPath(nextParam: string | null): string | null {
  if (!nextParam) return null;
  if (!nextParam.startsWith("/") || nextParam.startsWith("//")) return null;
  return nextParam;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading, setUser } = useAuth();
  const toast = useToast();

  const initialMode =
    searchParams.get("mode") === "register" ? "register" : "login";
  const nextPath = getSafeNextPath(searchParams.get("next"));

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authLoading || !user) return;
    if (nextPath && !(nextPath.startsWith("/admin") && user.role !== "admin")) {
      router.replace(nextPath);
      return;
    }
    router.replace(user.role === "admin" ? "/admin" : "/mi-cuenta");
  }, [authLoading, user, nextPath, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    let normalizedPhone = phone;
    if (mode === "register") {
      if (password !== confirmPassword) {
        setError("Las contraseñas no coinciden");
        return;
      }
      const phoneCheck = normalizePhoneCL(phone);
      if (!phoneCheck.normalized) {
        setError(phoneCheck.error ?? "Número de teléfono inválido");
        return;
      }
      normalizedPhone = phoneCheck.normalized;
      setPhone(normalizedPhone);
    }

    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : { full_name: fullName, phone: normalizedPhone, email, password };

      const loggedUser = await apiFetchJson<ApiUser>(
        endpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
        {
          skipAutoRefresh: true,
          errorFallback:
            mode === "login"
              ? "No se pudo iniciar sesión"
              : "No se pudo crear la cuenta",
        }
      );

      setUser(loggedUser);
      toast.success(
        mode === "login"
          ? "¡Bienvenida de vuelta!"
          : "¡Cuenta creada con éxito!"
      );

      if (
        nextPath &&
        !(nextPath.startsWith("/admin") && loggedUser.role !== "admin")
      ) {
        router.replace(nextPath);
      } else {
        router.replace(loggedUser.role === "admin" ? "/admin" : "/mi-cuenta");
      }
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Error de conexión con el servidor");
      }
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
            <span>Tu Cuenta</span>
          </div>

          <h1 className="mt-2 font-serif text-3xl font-medium text-yaya-wine">
            Accesorios <span className="italic text-yaya-accent">Yaya</span>
          </h1>
          <p className="mt-1 text-xs text-yaya-muted">
            {mode === "login"
              ? "Ingresa para revisar tus solicitudes o administrar la tienda."
              : "Crea tu cuenta para hacer seguimiento a todos tus pedidos."}
          </p>

          {/* Selector de pestaña Iniciar sesión / Crear cuenta */}
          <div
            role="tablist"
            aria-label="Tipo de acceso"
            className="mt-5 grid grid-cols-2 rounded-2xl bg-yaya-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`yaya-transition rounded-xl py-2 text-xs font-semibold ${
                mode === "login"
                  ? "bg-yaya-wine text-yaya-white shadow-sm"
                  : "text-yaya-muted hover:text-yaya-wine"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`yaya-transition rounded-xl py-2 text-xs font-semibold ${
                mode === "register"
                  ? "bg-yaya-wine text-yaya-white shadow-sm"
                  : "text-yaya-muted hover:text-yaya-wine"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label
                    htmlFor="full_name"
                    className="mb-1.5 block text-xs font-medium text-yaya-wine"
                  >
                    Nombre completo
                  </label>
                  <input
                    id="full_name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="María González"
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm text-yaya-wine outline-none transition-colors focus:border-yaya-wine"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-1.5 block text-xs font-medium text-yaya-wine"
                  >
                    Teléfono / WhatsApp
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    minLength={7}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onBlur={() => {
                      const check = normalizePhoneCL(phone);
                      if (check.normalized) {
                        setPhone(check.normalized);
                      }
                    }}
                    placeholder="9 1234 5678 o +56 9 1234 5678"
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white px-4 py-3 text-sm text-yaya-wine outline-none transition-colors focus:border-yaya-wine"
                  />
                  <p className="mt-1 text-[11px] text-yaya-muted">
                    Si no escribes +56, lo agregamos automáticamente al guardar.
                  </p>
                </div>
              </>
            )}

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
                placeholder="tu@correo.cl"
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
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white py-3 pl-4 pr-11 text-sm text-yaya-wine outline-none transition-colors focus:border-yaya-wine"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Ver contraseña"
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-yaya-muted transition-colors hover:text-yaya-wine"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label
                  htmlFor="confirm_password"
                  className="mb-1.5 block text-xs font-medium text-yaya-wine"
                >
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <input
                    id="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-yaya-wine/15 bg-yaya-white py-3 pl-4 pr-11 text-sm text-yaya-wine outline-none transition-colors focus:border-yaya-wine"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "Ocultar confirmación"
                        : "Ver confirmación"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-yaya-muted transition-colors hover:text-yaya-wine"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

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
              {mode === "login" ? (
                <Lock className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              <span>
                {loading
                  ? "Procesando…"
                  : mode === "login"
                    ? "Ingresar"
                    : "Crear mi cuenta"}
              </span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-yaya-bg text-sm text-yaya-muted">
          Cargando…
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
