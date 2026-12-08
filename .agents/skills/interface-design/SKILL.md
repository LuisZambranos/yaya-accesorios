---
name: interface-design
description: >-
  Craft-first interface design for dashboards, admin panels, SaaS apps, data interfaces,
  calendar schedules, and complex product UI refactors. Use when designing, building,
  or executing major UI redesigns for administrative panels, barber views, metrics,
  or complex interactive flows where design-system consistency and visual hierarchy matter.
---

# Interface Design (Craft & Product UI)

Build product and tool interfaces with the craft of top-tier product teams (Linear, Vercel, Stripe, Apple). Every decision is intentional, visual hierarchy is unmistakable, and small details elevate the interface above generic templates.

## Scope
- **Use for:** Dashboards (`/admin`), panel de barberos (`/barber`), portal de mis citas (`/mis-citas`), agendas de turnos, tablas de datos, métricas y rediseños estructurales profundos.
- **Diferencia con `frontend-design`:** Mientras que `frontend-design` gobierna la estética de la landing page y el marketing visual, `interface-design` gobierna las herramientas interactivas, densidad de datos y la arquitectura del sistema de diseño.

---

## 1. Visual Hierarchy & Composition (Anti-Flatness)
Defaults produce flatness: todo el mismo tamaño y peso, compitiendo por atención. El diseño de alta gama produce una jerarquía clara:
- **Un único punto focal por vista:** Cada pantalla tiene una acción prioritaria. Ese elemento domina por tamaño, contraste o espacio a su alrededor. Lo secundario se degrada deliberadamente.
- **El peso y la opacidad vencen al tamaño:**
  - En lugar de inventar 6 tamaños de fuente distintos, una misma medida (ej. 14px) sostiene tres niveles de información mediante peso y color:
    - *Valor principal:* 600 / primary (`text-white font-semibold`)
    - *Etiqueta / Label:* 500 / secondary (`text-slate-300 font-medium`)
    - *Metadato:* 400 / muted (`text-slate-500 font-normal`)
- **Métricas con decisión:**
  - ❌ *Plano:* "Ingresos" y "$48,200" en texto gris del mismo tamaño.
  - ✅ *Diseñado:* `INGRESOS` (11px, tracking amplio, muted) · `$48,200` (28px, font-bold, blanco/dorado, tabular-nums) · `+12%` (12px, badge sutil verde).

---

## 2. Regla de Distribución 60 / 30 / 10
- **60% Superficie Neutra:** El fondo dominante (slate oscuro, negro mate).
- **30% Estructura y Tono Secundario:** Tarjetas, tablas, barras laterales, contenedores.
- **10% Acento Intencional:** Color de identidad (dorado / amber) reservado exclusivamente para acciones primarias (CTAs), badges activos y foco. Si todo es dorado, nada resalta.

---

## 3. Elevación de Superficies en Dark Mode (Surface Elevation)
En temas oscuros, no uses sombras negras difusas (no se ven sobre fondos oscuros) ni bordes blancos agresivos.
- Utiliza **capas sutiles de luminosidad**:
  - `Nivel 0 (Canvas Base):` `#0a0f1d` o `#0f172a`
  - `Nivel 1 (Cards / Paneles):` Subir ~5-7% de luminosidad (`bg-slate-900` / `#162036`) con borde ultrafino translúcido (`border border-white/5` o `border-white/10`).
  - `Nivel 2 (Modales / Dropdowns / Sheets):` Subir ~10-12% (`bg-slate-800` / `#1e293b`) con borde `border-white/10` y sombra sutil.

---

## 4. Ritmo Espacial y Densidad en Píxeles
- **La densidad es una elección:**
  - Un panel de control de barbería con citas y turnos necesita ser compacto y ordenado (`p-3` o `p-4`, `gap-2` a `gap-3`).
  - Una tarjeta de resumen o perfil puede ser más espaciada (`p-6`).
- **Separación por espacio antes que por líneas:**
  - Prioriza el espacio en blanco y los contrastes de tono antes de saturar la pantalla con líneas divisorias (`<hr />` o bordes en cada fila).

---

## 5. Protocolo para Rediseños Bruscos o Estructurales
Cuando el usuario pida un cambio radical de diseño en una vista:
1. **Identificar el trabajo principal:** ¿Qué necesita ver y pulsar el barbero o admin en los primeros 3 segundos?
2. **Definir los tokens centrales:** Fondo, superficie elevada, texto principal, texto secundario, acento de estado.
3. **Auditar estados interactivos:** Definir explícitamente el estado *Empty* (sin citas hoy), *Loading* (skeleton idéntico a la tarjeta), *Active* y *Error*.
4. **Construir con rigor:** Aplicar la jerarquía visual de inmediato sin dejar elementos "por defecto".
