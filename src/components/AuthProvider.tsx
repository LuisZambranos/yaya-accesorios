"use client";

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { apiFetch, refreshAuthSession } from "@/lib/apiClient";
import { ApiUser } from "@/lib/apiTypes";

interface AuthContextValue {
  user: ApiUser | null;
  isLoading: boolean;
  setUser: (user: ApiUser | null) => void;
  refreshUser: () => Promise<ApiUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const VISIBILITY_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const lastCheckRef = useRef<number>(0);

  const refreshUser = useCallback(async (): Promise<ApiUser | null> => {
    try {
      const res = await apiFetch("/api/v1/auth/me", { cache: "no-store" });
      lastCheckRef.current = Date.now();
      if (!res.ok) {
        setUser(null);
        return null;
      }
      const data = (await res.json()) as ApiUser;
      setUser(data);
      return data;
    } catch {
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  // Al volver a la app/PWA tras varios minutos o días en segundo plano,
  // renueva silenciosamente la sesión para evitar expiraciones inesperadas.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastCheckRef.current < VISIBILITY_REFRESH_COOLDOWN_MS) {
        return;
      }
      lastCheckRef.current = Date.now();
      refreshAuthSession().then((ok) => {
        if (ok) {
          refreshUser();
        }
      });
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/v1/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        setUser,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return ctx;
}
