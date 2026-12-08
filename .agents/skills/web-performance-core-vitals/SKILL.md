---
name: web-performance-core-vitals
description: >-
  Web performance optimization, instant initial page load, Core Web Vitals
  (LCP, FCP, CLS, INP), blank screen elimination, bundle splitting, and critical
  rendering path. Use when diagnosing slow page loads, optimizing Vite/React bundle sizes,
  or accelerating mobile time-to-interactive.
---

# Web Performance & Core Web Vitals (Instant Load Guide)

Comprehensive guidelines to eliminate blank screens, slash initial load times from 8s to under 1.5s, and guarantee top Core Web Vitals on mobile networks.

## When to Apply
- When the initial page load feels slow or takes several seconds (> 2s).
- When the page shows a blank/white screen while JavaScript downloads.
- When optimizing Vite bundle chunks, asset loading, or image delivery.
- When improving LCP (Largest Contentful Paint), FCP (First Contentful Paint), or CLS.

---

## 1. Zero Blank Screen: The App Shell Pattern
- **Problema:** En SPAs de React con Vite, `<div id="root"></div>` está vacío por defecto. En conexiones 3G/4G móviles o CPUs lentas, el usuario ve una pantalla blanca durante 2 a 8 segundos mientras se descarga y procesa el bundle JS.
- **Solución Obligatoria:** Inyectar un App Shell / Skeleton ultraligero (< 2 KB) con CSS inline dentro de `<div id="root">` en `index.html`.
  - Debe mostrar inmediatamente el fondo oscuro de la barbería (`#0f172a`), el logotipo de la marca o un loader dorado minimalista con animación pulsante pura en CSS.
  - Cuando React se hidrata o monta (`root.render(<App />)`), React reemplaza automáticamente el interior de `#root`.
  - **Efecto para el cliente:** El usuario ve feedback visual en 100 ms (0 segundos de pantalla blanca).

---

## 2. Eliminación del Bundle Gigante (Code Splitting en Vite)
- **Problema:** Si `App.tsx` importa estáticamente páginas de administración, dashboards con `recharts`, calendarios o utilidades de exportación (`exceljs`), el cliente que solo entra a ver la barbería está descargando más de 1.5 MB de JavaScript innecesario.
- **Regla:** Toda ruta que no sea la vista inicial inmediata debe usar `React.lazy()` y `Suspense`:
  ```typescript
  const Booking = lazy(() => import("./ui/pages/Booking"));
  const Login = lazy(() => import("./ui/pages/Login"));
  const MyAppointments = lazy(() => import("./ui/pages/MyAppointments"));
  const BarberPage = lazy(() => import("./ui/pages/BarberPage"));
  const Admin = lazy(() => import("./ui/pages/Admin"));
  ```
- **Configuración de Chunks en `vite.config.ts`:**
  Configurar `rollupOptions.output.manualChunks` para separar proveedores de gran peso (`vendor-firebase`, `vendor-charts`, `vendor-icons`), evitando que un cambio en tu código invalide la caché de dependencias inmutables.

---

## 3. Optimización de Imágenes para Redes Celulares (LCP Accelerator)
- **Cero imágenes pesadas en crudo:** Nunca cargues imágenes directas de 2 MB a 5 MB desde ImgBB en el móvil.
  - Usa el CDN proxy ya configurado en el proyecto (`wsrv.nl`):
    `https://wsrv.nl/?url=${encodeURIComponent(imageUrl)}&w=640&q=80&output=webp`
  - Esto reduce imágenes de 4 MB a 30 KB en formato WebP con compresión de alta calidad.
- **Hero Image (LCP Prioritario):**
  - La imagen principal de la portada debe tener `fetchpriority="high"` y `loading="eager"`.
  - En `index.html`, añade `<link rel="preload" as="image" href="..." fetchpriority="high" />` para la portada.
- **Imágenes debajo del pliegue (Galerías, Barberos):**
  - Siempre `loading="lazy"` y `decoding="async"`.
  - Asigna `aspect-ratio` o dimensiones `width` y `height` en CSS para evitar **Cumulative Layout Shift (CLS)**.

---

## 4. Prioridad de Red y Preconnect
- Inyectar `<link rel="preconnect" href="https://wsrv.nl" crossorigin />` en `index.html` para negociar el handshake SSL antes de pedir las imágenes.
- Mantener los preconnects a Firebase Firestore e Identity Toolkit para acelerar la autenticación y las primeras consultas.

---

## 5. Caching & Stale-While-Revalidate
- Cachear en `localStorage` o IndexedDB las listas estáticas de la barbería (servicios, barberos, datos del local).
- Al abrir la página: renderizar de inmediato el contenido desde la caché local sin esperar a la red, y en segundo plano actualizar silenciosamente si hay cambios en Firestore.
