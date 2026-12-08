---
name: error-handling-patterns
description: >-
  Resilient error handling, custom error types, retry strategies, and defensive
  programming patterns. Use when writing backend API handlers, third-party integrations
  (WhatsApp, MercadoPago, Nodemailer), service methods, or async state handlers.
---

# Error Handling Patterns

Build resilient, predictable applications that handle failure gracefully without crashing, leaking sensitive details, or swallowing errors.

## Core Rules

### 1. Never Swallow Errors Silently
- ❌ **Anti-patrón:**
  ```typescript
  try {
    await sendWhatsAppNotification(phone, template);
  } catch (err) {
    // catch vacío o console.log simple que no propaga ni registra severidad
  }
  ```
- ✅ **Patrón correcto:**
  ```typescript
  try {
    await sendWhatsAppNotification(phone, template);
  } catch (err) {
    logger.error({ err, phone, template }, 'Failed to send WhatsApp notification');
    // Determinar si es recuperable, lanzar error tipado o registrar en Firestore para retry
    throw new ExternalServiceError('WhatsApp service unavailable', { cause: err });
  }
  ```

### 2. Distinguish Error Categories
- **Errores Operacionales / Recuperables:**
  - Timeouts de red, límite de tasa (rate limiting 429), datos de entrada inválidos (400), recurso temporalmente no disponible (503).
  - *Acción:* Reintentos con retroceso exponencial (*exponential backoff* con jitter), mensajes claros al usuario, validación temprana (*fail-fast*).
- **Errores de Programación / No Recuperables:**
  - Tipos nulos no controlados, variables de entorno faltantes, JSON malformado inesperado.
  - *Acción:* Fallar de inmediato, registrar con stack trace en Axiom/Pino y alertar.

### 3. Error Handling en Serverless Functions (Vercel)
- Todas las funciones en `packages/web/api` deben encapsular su ejecución en un try/catch de nivel superior.
- Retornar códigos de estado HTTP semánticos:
  - `400 Bad Request`: Payload o parámetros inválidos (usar validación de esquema).
  - `401 Unauthorized`: Token de autenticación ausente o inválido.
  - `403 Forbidden`: Usuario autenticado pero sin rol/permiso suficiente.
  - `404 Not Found`: Recurso inexistente (cita, cliente).
  - `409 Conflict`: Conflicto de estado (ej. horario ya reservado).
  - `500 Internal Server Error`: Fallo no previsto del servidor (no filtrar stack traces al cliente en producción).
- Estructura de respuesta de error unificada:
  ```json
  {
    "ok": false,
    "error": {
      "code": "SLOT_ALREADY_BOOKED",
      "message": "El horario seleccionado acaba de ser reservado por otro cliente."
    }
  }
  ```

### 4. Resiliencia en Integraciones Externas (Meta WhatsApp, MercadoPago, SMTP)
- Implementar timeouts explícitos (ej. `AbortSignal.timeout(8000)`) para evitar que funciones serverless se queden colgadas hasta el límite de Vercel.
- Proteger contra ejecuciones duplicadas usando **idempotencia** (tokens o flags `emailSentTypes`/`whatsappSentTypes` en Firestore).
