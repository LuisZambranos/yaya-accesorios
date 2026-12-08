"use client";

import { CSSProperties, ReactNode, useEffect, useRef, useState } from "react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Retraso escalonado en milisegundos (ej. 80, 160, 240). */
  delay?: number;
  /** Si es true, activa la entrada inmediatamente al montar (ideal para el Hero). */
  immediate?: boolean;
}

/**
 * Componente reutilizable de transición de entrada suave.
 * Usa las variables --duration-reveal, --ease-editorial y --reveal-distance de :root,
 * y respeta automáticamente prefers-reduced-motion.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  immediate = false,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (immediate) {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    const element = ref.current;
    if (!element) return;

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [immediate]);

  const style: CSSProperties | undefined =
    delay > 0 ? { transitionDelay: `${delay}ms` } : undefined;

  return (
    <div
      ref={ref}
      style={style}
      className={`yaya-reveal ${visible ? "yaya-reveal-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
