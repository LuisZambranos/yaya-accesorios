---
name: mobile-first-ux
description: >-
  Mobile-first responsive design, touch ergonomics, thumb-zone navigation,
  mobile viewport handling (dvh/svh), and mobile booking flow optimization.
  Use when designing, building, or refactoring components and screens for mobile users,
  touch devices, responsive layouts, or form flows.
---

# Mobile-First UX & Touch Ergonomics Guide

Over 90% of barbershop customers visit on mobile devices. Design and engineer every feature starting from small screens (360px – 430px) before scaling up to tablet or desktop.

## When to Apply
- Creating or editing any customer-facing UI component, card, or modal.
- Building the appointment booking flow, barber selection, or calendar.
- Handling responsive layouts, touch interactions, or viewport sizing.
- Preventing iOS Safari and Android Chrome mobile quirks.

---

## 1. Ergonomía del Pulgar (Thumb Zone Architecture)
- **Acciones Críticas Abajo:** En pantallas modernas de 6.7", la parte superior de la pantalla es difícil de alcanzar con una mano.
  - El botón principal de reserva ("Reservar Hora") debe ser accesible cerca de la parte inferior (Sticky Bottom CTA o barra flotante fija con `pb-[max(1rem,env(safe-area-inset-bottom))]`).
- **Bottom Sheets en lugar de Modales Flotantes:**
  - Para seleccionar barberos, servicios o detalles de confirmación, utiliza hojas inferiores (*bottom sheets / drawer*) que suban desde el borde inferior de la pantalla y se puedan cerrar deslizando hacia abajo.
  - Evita modales centrados pequeños con botones de cerrar "X" diminutos en la esquina superior derecha.

---

## 2. Touch Targets & Espaciado Táctil
- **Tamaño Mínimo:** Todo elemento interactivo (botones, chips de hora, pestañas, selectores) debe tener un área táctil mínima de **44x44px** (idealmente **48x48px**).
- **Chips de Horarios:**
  - Presenta las horas disponibles como chips/botones grandes en una cuadrícula adaptable (`grid-cols-3` o `grid-cols-4` con `py-3 px-2`), no en un dropdown `<select>` incómodo.
- **Evitar Toques Fantasma:**
  - Mantén un margen mínimo de `8px` a `12px` entre botones adyacentes para prevenir toques accidentales con dedos gruesos.

---

## 3. Prevención de Bugs Específicos de iOS Safari y Android
- **Regla Anti-Zoom de iOS (Crítica):**
  - Todo `<input>`, `<select>` y `<textarea>` DEBE tener un tamaño de fuente de al menos **`16px`** (`text-base`).
  - *Si un input tiene `text-sm` (14px), iOS Safari hace un zoom forzado automático al hacer focus, rompiendo el encuadre de la página.*
- **Unidades de Viewport Dinámicas (`100dvh`):**
  - Usa siempre `h-[100dvh]` o `min-h-[100dvh]` en lugar de `100vh`.
  - `100vh` no descuenta la barra de direcciones del navegador móvil, provocando que los botones inferiores queden ocultos o recortados.
- **Safe Areas para Dispositivos con Notch / Dynamic Island:**
  - Incluye soporte para `env(safe-area-inset-bottom)` y `env(safe-area-inset-top)` en footers y headers fijados.
- **Teclados Móviles Inteligentes:**
  - Teléfono: `type="tel"` o `inputMode="tel"`.
  - Códigos numéricos: `inputMode="numeric"` y `pattern="[0-9]*"`.
  - Email: `type="email"`, `autoCapitalize="none"`.

---

## 4. Retroalimentación Táctil Inmediata (Tactile Feedback)
- En móvil **no existe el cursor ni el `:hover` persistente**. Si un botón solo tiene `:hover`, en móvil se siente muerto o el estilo queda "atascado" tras tocarlo.
- **Siempre estilizar `:active`:**
  - `active:scale-[0.97] active:brightness-90 transition-transform duration-100`
  - Esto proporciona una sensación táctil instantánea y fluida como si fuera una app nativa.

---

## 5. Flujos de Cita Paso a Paso (Wizard Móvil)
- Nunca presentes un formulario largo y abrumador en una sola pantalla móvil.
- Divide el flujo en pasos limpios y ligeros con indicador de progreso visual:
  1. *Seleccionar Servicio*
  2. *Seleccionar Barbero*
  3. *Elegir Fecha y Hora*
  4. *Datos del Cliente y Confirmación*
- Mantén el resumen del precio y la duración siempre visible para generar certeza y confianza.
