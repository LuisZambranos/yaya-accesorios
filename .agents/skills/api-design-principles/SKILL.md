---
name: api-design-principles
description: >-
  RESTful API design and Serverless endpoint architecture. Use when creating,
  refactoring, or reviewing Vercel Functions in packages/web/api, webhooks
  (MercadoPago, Cron jobs), HTTP status codes, and request/response contracts.
---

# API Design Principles

Design robust, predictable, and secure serverless endpoints tailored to Vercel Functions and webhooks.

## 1. Resource & Routing Architecture
- Endpoints must represent resources using nouns, not verbs:
  - ❌ `/api/createAppointment`, `/api/deleteBarber`
  - ✅ `/api/appointments` (POST para crear, GET para listar)
  - ✅ `/api/appointments/[id]` (GET, PATCH, DELETE)
- Para webhooks o tareas especializadas que no son CRUD clásico, usa nombres declarativos de evento/proceso:
  - `/api/mercadopago-webhook`
  - `/api/cron-reminders`

## 2. HTTP Methods & Semantics
- `GET`: Idempotente y seguro. Nunca mutar datos ni disparar correos en una petición GET.
- `POST`: Creación de nuevos recursos o procesamiento de webhooks/pagos.
- `PATCH`: Modificación parcial (ej. actualizar solo el estado de una cita a `confirmed`).
- `PUT`: Reemplazo completo del recurso.
- `DELETE`: Eliminación o baja lógica (soft delete).

## 3. Idempotency & Webhooks Safety
- **Webhooks (MercadoPago):**
  - Los proveedores de pago pueden reenviar el mismo webhook múltiples veces si hay lag de red.
  - Guarda un registro o clave de idempotencia (`payment_id`) y verifica si ya fue procesado antes de emitir tickets o alterar citas.
  - Retorna `200 OK` rápidamente una vez recibido y verificado para evitar reintentos infinitos del proveedor.
- **Protección de Funciones Sensibles:**
  - Toda lógica privada no expuesta debe residir en `api/_lib/` (Vercel ignora carpetas con prefijo `_`).
  - Proteger endpoints críticos (como cron jobs) mediante headers de autorización:
    ```typescript
    const authHeader = req.headers['authorization'];
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    ```

## 4. Input Validation & Type Safety
- Valida exhaustivamente el cuerpo (`req.body`) y los parámetros (`req.query`) antes de ejecutar lógica de negocio.
- Sanitiza cadenas de texto para prevenir inyecciones o datos corruptos en la base de datos.
- Define tipos TypeScript compartidos en `packages/core` para que tanto el frontend como el backend consuman exactamente el mismo contrato de datos.
