---
name: vercel-react-best-practices
description: >-
  React 19 and Vercel performance optimization guidelines. Use when writing,
  reviewing, or refactoring React components, hooks, data fetching, bundle
  optimization, state management, or component render cycles.
---

# Vercel React Best Practices

Comprehensive performance optimization guide for React and modern Vite/Vercel applications, adapted from Vercel Engineering principles.

## When to Apply
- Creating new React components, pages, or custom hooks.
- Implementing asynchronous operations or client-side data fetching.
- Reviewing code for unnecessary re-renders or performance bottlenecks.
- Optimizing bundle size and runtime memory footprint.

## Rule Hierarchy by Impact

### 1. Eliminating Waterfalls (CRITICAL)
- **`async-parallel`**: Use `Promise.all()` or `Promise.allSettled()` for independent operations instead of sequential `await`.
  ```typescript
  // ❌ Anti-patrón: Carga secuencial (doble tiempo de red)
  const barbers = await getBarbers();
  const services = await getServices();

  // ✅ Óptimo: Carga en paralelo
  const [barbers, services] = await Promise.all([
    getBarbers(),
    getServices()
  ]);
  ```
- **`async-cheap-condition-before-await`**: Evalúa condiciones síncronas baratas antes de disparar promesas remotas o suscripciones pesadas.
- **`async-defer-await`**: Mueve el `await` únicamente dentro de la rama lógica donde el dato se necesita realmente, no al inicio de la función.

### 2. Bundle Size Optimization (CRITICAL)
- **`bundle-barrel-imports`**: Evita importar desde barrel files gigantes si no se hace tree-shaking perfecto. En librerías pesadas como `lucide-react` o utilidades, importa directamente el símbolo específico o verifica que el bundler no empaquete todo el paquete.
- **`bundle-dynamic-imports`**: Divide el código usando `React.lazy()` y `Suspense` para componentes pesados que no se muestran en el viewport inicial (ej. Modales, paneles de administración, calendarios complejos, librerías de gráficos como `recharts`, exportadores como `exceljs`).
- **`bundle-defer-third-party`**: Carga scripts de analytics, píxeles o SDKs secundarios después de la hidratación y renderizado inicial interactivo.

### 3. Re-render Optimization (MEDIUM-HIGH)
- **Lazy State Initialization**: Pasa una función a `useState` cuando el estado inicial requiera cálculos o acceso a `localStorage`:
  ```typescript
  // ❌ Se ejecuta en CADA render
  const [savedSettings] = useState(JSON.parse(localStorage.getItem('settings') || '{}'));

  // ✅ Solo se evalúa en el montaje inicial
  const [savedSettings] = useState(() => JSON.parse(localStorage.getItem('settings') || '{}'));
  ```
- **Estabilidad de referencias**: No pases objetos literales o callbacks anónimos como props a componentes hijos memorizados con `React.memo`.
- **Colocación de estado**: Mantén el estado lo más cerca posible de donde se utiliza para evitar que cambios locales provoquen re-renders en el árbol completo (ej. formularios de búsqueda o inputs de reserva).
- **Evitar Derived State en `useEffect`**: Si un valor se puede calcular directamente a partir de las `props` o del estado existente en tiempo de renderizado, calcúlalo al vuelo o con `useMemo`, nunca dispares un `useEffect` con `setState`.

### 4. Client-Side Data & Cache Management
- Usa estrategias de lectura en caché con revalidación en segundo plano (SWR / Stale-While-Revalidate pattern).
- Si usas suscripciones en tiempo real (ej. `onSnapshot` de Firestore), asegúrate de desuscribirte limpiamente en la función de limpieza de `useEffect`.
- Evita escuchar colecciones enteras cuando solo necesitas un documento específico o una ventana de tiempo acotada (ej. citas de la semana actual).

### 5. DOM & Rendering Performance
- Siempre proporciona `key` estables y únicas en listas (`item.id`, nunca índices del array `index` si la lista es dinámica o reordenable).
- Utiliza `content-visibility: auto` en secciones largas debajo del pliegue (galería de cortes, testimonios) para evitar que el navegador renderice nodos fuera de pantalla antes de tiempo.
