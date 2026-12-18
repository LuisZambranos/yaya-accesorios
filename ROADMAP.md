# Roadmap de Mejoras — Accesorios Yaya

> **Regla de uso de este documento (Log Trazable):**
> Este archivo es el registro maestro de trazabilidad del proyecto. **No se reescribe ni se borra el historial**: a medida que completemos cada tarea, marcaremos su casilla `[x]` (y opcionalmente fecha/commit). Todo requerimiento o ajuste que surja fuera del plan original se documentará explícitamente en la sección **[Registro de Cambios Fuera del Roadmap](#-registro-de-cambios-fuera-del-roadmap)** al final del documento.

---

## Contexto Técnico Actual (Línea Base)

- **Frontend:** Next.js 15.3.3 (App Router), React 19, TypeScript, Tailwind CSS (`src/`).
- **Backend:** FastAPI en Vercel Python Serverless (`/api/(.*)` → `api/index.py`).
- **Base de datos:** PostgreSQL (Docker local / Neon producción) con SQLAlchemy 2.0 + Alembic (última migración: `0003_product_sku_measure_review.py`).
- **Autenticación actual:** JWT HS256 (7 días) en cookie HttpOnly `yaya_admin_token`, hash Argon2id, tabla `users` ya cuenta con columna `role` (`admin` / `customer`), pero `/v1/auth/login` y `/v1/auth/me` están restringidos solo a `admin` y la ruta frontend es `/admin/login`.
- **Carrito actual:** `CartDrawer.tsx` arma un mensaje de WhatsApp directo sin persistir pedidos en BD.
- **Admin actual:** `AdminShell.tsx` con 4 secciones (`overview`, `inventory`, `categories`, `settings`).

---

## Resumen de Fases y Dependencias

| Fase       | Módulo                                                                    | Prioridad  | Depende de  |   Estado   |
| :--------- | :------------------------------------------------------------------------ | :--------: | :---------: | :--------: |
| **Fase 0** | Preparación, cliente HTTP y variables de entorno                          |    Alta    |      —      | Completada |
| **Fase 1** | Auth unificado (`/login`), clientes y sesión persistente (sin expiración) |    Alta    |   Fase 0    | Completada |
| **Fase 2** | Inventario avanzado (En stock vs Bajo pedido / proveedor)                 |    Alta    |   Fase 0    | Completada |
| **Fase 3** | Pedidos en la web (Checkout, anónimos, ID único, estados)                 |    Alta    | Fases 1 y 2 | Completada |
| **Fase 4** | Notificaciones por correo (Admin + Cliente)                               |    Alta    |   Fase 3    | Completada |
| **Fase 5** | Panel Admin: Gestión de pedidos + botones WhatsApp con plantillas         |    Alta    |   Fase 3    | Completada |
| **Fase 6** | Portal del cliente (`/mi-cuenta` y seguimiento de pedidos)                | Media-Alta | Fases 1 y 3 | Completada |
| **Fase 7** | PWA instalable (Manifest, Service Worker, íconos, botón instalar)         | Media-Alta |   Fase 1    | Completada |
| **Fase 8** | Notificaciones Web Push (Admin primero, estándar VAPID)                   |    Alta    | Fases 3 y 7 | Completada |
| **Fase 9** | Pruebas integrales E2E, móvil real y salida a producción                  |    Alta    |  Fases 1–8  | Pendiente  |

---

## Fase 0: Preparación y Base Técnica

- [x] **0.1. Verificar baseline local:** levantar PostgreSQL local, confirmar migraciones Alembic hasta `0003`, comprobar `npm run typecheck` y `uvicorn` local.
- [x] **0.2. Actualizar `.env.example` y `api/app/core/config.py`:** dejar declaradas las nuevas variables de entorno opcionales con valores seguros para dev:
  - Auth: `JWT_ACCESS_EXPIRE_MINUTES` (ej. `30`), `JWT_REFRESH_EXPIRE_DAYS` (ej. `180`).
  - Email: `EMAIL_PROVIDER` (`resend` | `smtp` | `console`), `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`.
  - Web Push: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
- [x] **0.3. Crear cliente HTTP centralizado en frontend (`src/lib/apiClient.ts`):** wrapper sobre `fetch` con `credentials: "include"`, manejo uniforme de errores y gancho para auto-refresh ante respuestas `401`.

---

## Fase 1: Autenticación Unificada (`/login`), Clientes y Sesión Persistente

> **Objetivo:** Reemplazar `/admin/login` por `/login` para admin y clientes, y eliminar el cierre inesperado de sesión usando **Access Token + Refresh Token rotativo en BD** (sin necesidad de Firebase).

### Backend (FastAPI + PostgreSQL)

- [x] **1.1. Migración Alembic `0004_auth_customers_and_sessions.py`:**
  - Extender tabla `users`: agregar `full_name` (`String(160)`, nullable), `phone` (`String(32)`, nullable), `is_active` (`Boolean`, default `true`), `updated_at` (`DateTime(timezone=True)`).
  - Crear tabla `user_sessions` (refresh tokens): `id`, `user_id` (FK `users.id`, `ON DELETE CASCADE`), `token_hash` (SHA-256 único), `user_agent` (`String(255)`), `expires_at`, `last_used_at`, `revoked_at` (nullable), `created_at`.
- [x] **1.2. Sistema de doble cookie HttpOnly (Sesión persistente real):**
  - `yaya_access_token`: JWT corto (30 min), `HttpOnly`, `Secure` en prod, `SameSite=Lax`, `Path=/`.
  - `yaya_refresh_token`: token opaco aleatorio criptográfico (`secrets.token_urlsafe(48)`), duración **180 días** con ventana deslizante (_sliding session_: cada refresh renueva otros 180 días), `HttpOnly`, `Secure` en prod, `SameSite=Lax`, `Path=/api/v1/auth`.
  - Al usar un refresh token, se rota por uno nuevo y se actualiza `last_used_at`. Si se detecta reuso de un token revocado, se revoca la familia de sesiones por seguridad.
- [x] **1.3. Endpoints en `api/app/routers/auth.py`:**
  - `POST /api/v1/auth/register`: registro de clientes (`role="customer"`), exige `full_name`, `email`, `phone`, `password`. _(Nota: la vinculación automática de pedidos anónimos previos se conectará al implementar `orders` en Fase 3)._
  - `POST /api/v1/auth/login`: permitir tanto `admin` como `customer` activos; emitir ambas cookies y devolver `UserOut` (incluyendo `role`, `full_name`, `phone`).
  - `POST /api/v1/auth/refresh`: valida `yaya_refresh_token` contra `user_sessions`, rota el token y emite nuevo `yaya_access_token`.
  - `GET /api/v1/auth/me`: cambiar dependencia de `require_admin` a `get_current_user` para que sirva a clientes y admin.
  - `PATCH /api/v1/auth/me`: permitir actualizar `full_name` y `phone` (y endpoint separado para cambio de contraseña).
  - `POST /api/v1/auth/logout`: revoca la sesión actual en BD y borra ambas cookies.
  - `POST /api/v1/auth/logout-all`: revoca todas las sesiones del usuario en BD.

### Frontend (Next.js)

- [x] **1.4. `AuthProvider` (`src/components/AuthProvider.tsx`):**
  - Estado global de sesión (`user`, `isLoading`, `refreshSession`, `logout`).
  - Auto-refresh silencioso al recibir `401` desde `apiClient` (con cola de promesas para evitar múltiples llamadas simultáneas a `/refresh`).
  - Listener en `document.addEventListener("visibilitychange")` para refrescar silenciosamente cuando la mamá vuelve a abrir la PWA tras días sin usarla.
- [x] **1.5. Nueva ruta `/login` (`src/app/login/page.tsx`):**
  - Pestañas limpias: **"Iniciar sesión"** y **"Crear cuenta"** (registro de clientes).
  - Redirección inteligente post-login: si hay `?next=...` seguro vuelve ahí; si no, `admin` → `/admin` y `customer` → `/` (se conectará a `/mi-cuenta` en Fase 6).
- [x] **1.6. Redirección de compatibilidad en `/admin/login`:**
  - Convertir `src/app/admin/login/page.tsx` en redirección automática a `/login?next=/admin` para no romper enlaces antiguos ni favoritos.
- [x] **1.7. Actualizar `NavbarAuthButton.tsx` y `AdminDashboard.tsx`:**
  - En Navbar: visitante → `/login`; cliente → badge con su nombre + cerrar sesión (enlaza a `/mi-cuenta` en Fase 6); admin → **"Panel Admin"** (`/admin`).
  - En `/admin`: proteger acceso verificando `user.role === "admin"`, redirigiendo a `/login?next=/admin` si no corresponde.

---

## Fase 2: Inventario Avanzado ("En Stock" vs "Bajo Pedido / Proveedor")

> **Objetivo:** Reflejar la operación real de Accesorios Yaya, donde muchas joyas se publican sin stock físico propio y se confirman con el proveedor cuando un cliente las solicita.

### Backend

- [x] **2.1. Migración Alembic `0005_advanced_inventory.py`:**
  - Agregar a `products`:
    - `availability_mode`: `String(24)`, default `"in_stock"`, valores permitidos:
      - `in_stock`: disponible en stock físico inmediato (usa `stock > 0`).
      - `on_demand`: bajo pedido / sujeto a consulta con proveedor (se puede solicitar aunque `stock == 0`).
      - `out_of_stock`: agotado temporalmente (visible pero no solicitable).
    - `lead_time_note`: `String(120)`, nullable (ej. `"Confirmación con proveedor · entrega en 2-4 días"`).
    - `supplier_note`: `Text`, nullable (**privado solo para admin**, ej. nombre/código del proveedor o costo referencial).
  - Migrar datos existentes de forma segura: productos con `is_available=True` y `stock > 0` → `in_stock`; `is_available=False` o `stock == 0` → `out_of_stock`.
- [x] **2.2. Actualizar schemas y router de productos (`catalog.py`, `products.py`):**
  - Exponer `availability_mode` y `lead_time_note` en respuestas públicas.
  - Exponer `supplier_note` **únicamente** en endpoints de admin (nunca en el catálogo público).
  - Permitir filtro por `availability_mode` en el listado de inventario admin.

### Frontend

- [x] **2.3. Catálogo público (`ProductCard.tsx`, `ProductActions.tsx`, `CartProvider.tsx`, `CartDrawer.tsx`):**
  - Badge visual claro en tarjetas y ficha de producto:
    - `in_stock`: disponible inmediato (o "Últimas unidades" si `stock <= 2`).
    - `on_demand`: badge elegante **"Bajo pedido"** + nota de confirmación con proveedor.
    - `out_of_stock`: **"Agotado"** (botón deshabilitado).
  - En `CartProvider` y `CartDrawer`: si un producto es `on_demand`, permitir agregar y ajustar cantidades (ej. tope razonable de 10 unidades) sin quedar bloqueado por `stock === 0`, e identificar visualmente con etiqueta `"Bajo pedido"` cada ítem que requiera consulta al proveedor.
- [x] **2.4. Formulario e inventario en `/admin` (`ProductFormModal.tsx`, `AdminDashboard.tsx`):**
  - Selector de modo de disponibilidad (`En stock físico`, `Bajo pedido (proveedor)`, `Agotado`).
  - Campos para `Nota de plazo (pública)` y `Nota de proveedor (solo admin)`.
  - Filtros rápidos en el listado de inventario por modo de disponibilidad.

---

## Fase 3: Sistema de Pedidos / Solicitudes en la Web

> **Objetivo:** Permitir que los clientes (logueados o anónimos) envíen solicitudes formales desde la página, generando un ID único trazable y estados claros.

### Backend

- [x] **3.1. Migración Alembic `0007_orders_system.py`:** *(numerada `0007` tras `0006_supplier_fields.py`)*
  - Tabla `orders`:
    - `id` (PK), `order_code` (`String(24)`, único, indexado, formato `YAYA-YYMMDD-XXXX` o correlativo `YAYA-0001`).
    - `user_id` (FK nullable a `users.id`, `ON DELETE SET NULL`).
    - Snapshot de contacto (obligatorios): `customer_name`, `customer_email`, `customer_phone`.
    - `customer_notes` (`Text`, nullable), `admin_notes` (`Text`, nullable).
    - `status` (`String(32)`, indexado, default `"pending"`):
      1. `pending` — Recibida / Pendiente
      2. `checking_supplier` — Consultando con proveedor
      3. `confirmed` — Confirmado / Disponible
      4. `in_preparation` — En preparación / En camino
      5. `ready` — Listo para entrega / Envío
      6. `completed` — Realizado / Entregado
      7. `cancelled` — Cancelado / Sin disponibilidad
    - `total_clp` (`Integer`), `has_on_demand_items` (`Boolean`, default `false`).
    - `tracking_token` (`String(64)`, único, para seguimiento seguro de pedidos anónimos).
    - `created_at`, `updated_at`.
  - Tabla `order_items`:
    - `id`, `order_id` (FK `orders.id`, `ON DELETE CASCADE`), `product_id` (FK nullable `products.id`, `ON DELETE SET NULL`).
    - Snapshots inmutables: `product_name`, `product_sku`, `material`, `measure_or_fit`, `unit_price_clp`, `quantity`, `availability_mode_snapshot`, `image_url_snapshot`.
  - Tabla `order_status_history`:
    - `id`, `order_id`, `from_status`, `to_status`, `note`, `changed_by_user_id` (nullable), `created_at`.
- [x] **3.2. Endpoints públicos / clientes (`api/app/routers/orders.py`):**
  - `POST /api/v1/orders`:
    - Acepta usuario autenticado o anónimo.
    - Valida obligatoriamente `customer_name`, `customer_email` (formato email válido) y `customer_phone` (normalizado para WhatsApp).
    - Recalcula precios y totales desde la BD (nunca confía en precios del cliente).
    - Verifica disponibilidad: rechaza si algún ítem está `out_of_stock` o supera stock físico en `in_stock`; permite `on_demand` marcando `has_on_demand_items = True`.
    - Descuenta stock de ítems `in_stock` dentro de la misma transacción (con `SELECT ... FOR UPDATE` para evitar sobreventa concurrente).
    - Crea `orders`, `order_items` y el primer registro en `order_status_history`.
    - *(Correo al admin/cliente y Web Push se conectan en Fases 4 y 8).*
  - `GET /api/v1/orders/my`: lista pedidos del cliente autenticado, con filtro `active_only=true|false`.
  - `GET /api/v1/orders/track/{order_code}?token=...`: devuelve estado y detalle resumido del pedido (sin exponer datos sensibles de otros usuarios ni notas internas del admin).

### Frontend

- [x] **3.3. Flujo de Checkout (`src/app/checkout/page.tsx` + botón en `CartDrawer.tsx`):**
  - En `CartDrawer.tsx`: botón principal **"Finalizar solicitud en la web"** (lleva a `/checkout`) y botón secundario discreto **"Solo consultar por WhatsApp"**.
  - En `/checkout`:
    - Resumen del carrito con indicación clara de qué piezas son `"En stock"` y cuáles `"Bajo pedido"`.
    - Formulario con validación estricta: **Nombre completo**, **Teléfono / WhatsApp** y **Correo electrónico** (obligatorios; prellenados si tiene sesión iniciada) + campo opcional de comentarios.
    - Opción no intrusiva: _"¿Ya tienes cuenta? Inicia sesión para guardar tu historial"_.
- [x] **3.4. Pantalla de Confirmación y Seguimiento (`src/app/pedido/[orderCode]/page.tsx`):**
  - Muestra el **ID de solicitud (`YAYA-XXXX`)** con botón copiar.
  - Línea de tiempo visual del estado actual.
  - **Botón principal de WhatsApp con plantilla prellenada** hacia la tienda (incluyendo `order_code`, nombre del cliente, correo/teléfono, lista de productos con SKU y cantidad, marca de "Bajo pedido" si aplica, y total).
  - Si fue anónimo, tarjeta opcional para crear cuenta rápida con ese mismo correo y ver su historial en el futuro.
  - Vaciar carrito tras confirmación exitosa.

---

## Fase 4: Notificaciones por Correo Electrónico

> **Objetivo:** Que cada solicitud llegue automáticamente al correo de tu mamá (con todos los detalles y accesos rápidos) y al correo del cliente como comprobante.

- [x] **4.1. Servicio de correo (`api/app/core/email_service.py`):**
  - Integración recomendada con **Resend API** vía `httpx` (ya instalado en `requirements.txt`; 3.000 correos/mes gratis, excelente entregabilidad y compatible 100% con Vercel Serverless sin bloqueos de puertos SMTP).
  - Fallback `console` en desarrollo local (imprime el correo en logs cuando no hay API key).
  - Manejo defensivo de errores (`try/except` con logging estructurado): un fallo del proveedor de correo jamás bloquea la creación del pedido.
- [x] **4.2. Plantillas HTML responsivas (estética Yaya):**
  - **Correo al Admin (Nueva solicitud):** ID de solicitud, datos del cliente (nombre, teléfono, correo), tabla de joyas (resaltando badge `BAJO PEDIDO`), total CLP, botón **"Abrir en Panel Admin"** (`/admin?tab=orders&order=YAYA-XXXX`) y botón **"Responder por WhatsApp"** (link `api.whatsapp.com/send` directo al cliente).
  - **Correo al Cliente (Confirmación):** ID de solicitud, resumen de joyas, estado inicial, botón **"Ver estado de mi solicitud"** (`/pedido/YAYA-XXXX?token=...`) y botón **"Consultar por WhatsApp"**.
  - **Correo al Cliente (Actualización de estado):** opcional al cambiar a `confirmed`, `ready` o `cancelled` (controlado por un checkbox en el panel admin).
- [x] **4.3. Configuración del correo receptor en `/admin` → Configuración:**
  - Utilizar `store_settings.contact_email` (ya existe en el modelo `StoreSettings`) como destinatario principal del admin, con aviso visual en `/admin` si aún no ha sido configurado.

---

## Fase 5: Panel Admin — Gestión de Pedidos y Plantillas de WhatsApp

> **Objetivo:** Darle a tu mamá un centro de control cómodo (especialmente en móvil) para gestionar cada solicitud, cambiar estados y contactar al cliente o al proveedor en un toque.

### Backend

- [x] **5.1. Endpoints Admin en `api/app/routers/orders.py` (`require_admin`):**
  - `GET /api/v1/admin/orders`: listado paginado con filtros por `status`, `has_on_demand_items` y búsqueda por `order_code`, `customer_name`, `customer_phone` o `customer_email`.
  - `GET /api/v1/admin/orders/stats`: conteos por estado (pendientes, consultando proveedor, confirmados, listos, realizados del mes) para KPIs y badges.
  - `GET /api/v1/admin/orders/{id}`: detalle completo + `order_items` (con datos de proveedor actuales del producto) + `order_status_history`.
  - `PATCH /api/v1/admin/orders/{id}/status`: cambia estado, registra historial, opcionalmente envía correo al cliente; ajusta `stock` físico y `reserved_stock` al pasar a `completed` o `cancelled`.
  - `PATCH /api/v1/admin/orders/{id}/notes`: guarda `admin_notes` internas.

### Frontend

- [x] **5.2. Integrar pestaña "Pedidos" en `AdminShell.tsx`:**
  - Agregar tab `"orders"` con ícono y badge numérico de solicitudes en `pending` + `checking_supplier`.
  - En barra inferior móvil (`mobilePrimaryTabs`), priorizar: **Inicio · Pedidos · Joyas · Más** (moviendo Categorías y Configuración al sheet "Más").
- [x] **5.3. Vista `AdminOrdersPanel.tsx`:**
  - Tarjetas limpias con código `YAYA-XXXX`, fecha, cliente, cantidad de piezas, badge `"Bajo pedido"` si corresponde, total y pill de estado con color semántico, más modal de detalle.
  - Selector rápido de cambio de estado con nota opcional y toggle `"Notificar al cliente por correo"`.
  - Campo de notas internas privadas para tu mamá.
- [x] **5.4. Utilidad de plantillas WhatsApp (`src/lib/whatsappTemplates.ts`):**
  - **Botón "WhatsApp al cliente"** con menú de plantillas listas (inyecta `order_code`, nombre del cliente, listado de productos con SKU y total):
    1. _Saludo / Recibida_
    2. _Consultando disponibilidad con proveedor_
    3. _Confirmado y datos de pago/entrega_
    4. _Listo para retiro / envío_
    5. _Sin disponibilidad (ofrecer alternativa)_
  - **Botón "Consultar al proveedor"** (cuando hay ítems `on_demand`): genera un mensaje limpio solo con los productos bajo pedido (SKU, nombre, medida/material, cantidad) para reenviar al vendedor mayorista.
- [x] **5.5. Actualizar `AdminOverview.tsx`:**
  - Sumar tarjetas de KPIs de pedidos (Solicitudes nuevas, Consultando proveedor, Listas para entrega).

---

## Fase 6: Portal del Cliente (`/mi-cuenta`)

> **Objetivo:** Que los clientes registrados puedan revisar sus solicitudes activas, su historial completo y escribir por WhatsApp sobre un pedido específico en un toque.

- [x] **6.1. Página `src/app/mi-cuenta/page.tsx`:**
  - Protegida para usuarios autenticados (si no hay sesión, redirige a `/login?next=/mi-cuenta`).
  - **Tab "Pedidos en curso":** muestra únicamente solicitudes cuyo estado NO sea `completed` ni `cancelled`, con indicador visual de progreso paso a paso.
  - **Tab "Historial":** muestra pedidos `completed` y `cancelled`.
  - En cada pedido: ID (`YAYA-XXXX`), fecha, detalle de joyas, total, estado actual y **botón "Preguntar por WhatsApp"** con plantilla prellenada que extrae automáticamente el ID, nombre del cliente y productos de ese pedido.
  - **Tab "Mis datos":** formulario para editar nombre, teléfono y cerrar sesión.

---

## Fase 7: PWA Instalable

> **Objetivo:** Que tu mamá (y sus clientes) puedan instalar Accesorios Yaya en la pantalla de inicio del celular como una app nativa, con acceso directo al catálogo y al panel `/admin`.

- [x] **7.1. Generar íconos PWA optimizados en `public/icons/`:**
  - `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` (180x180) a partir de `public/Yaya-Logo.png`.
- [x] **7.2. Manifest de Web App (`src/app/manifest.ts`):**
  - `name: "Accesorios Yaya"`, `short_name: "Yaya"`, `display: "standalone"`, `start_url: "/"`, `theme_color` y `background_color` alineados a la paleta Yaya.
  - `shortcuts`: accesos directos rápidos a `"Panel Admin"` (`/admin`) y `"Mis pedidos"` (`/mi-cuenta`).
- [x] **7.3. Metadatos iOS y viewport en `src/app/layout.tsx`:**
  - `appleWebApp: { capable: true, statusBarStyle: "default", title: "Yaya" }`, `icons.apple`, y configuración correcta de `themeColor`.
- [x] **7.4. Service Worker (`public/sw.js`) + registrador (`src/components/PwaRegistrar.tsx`):**
  - Registro limpio en cliente (`navigator.serviceWorker.register("/sw.js")`).
  - Caché segura: **no cachear `/api/*`** para evitar datos obsoletos de stock/pedidos; cachear íconos estáticos.
  - Handlers `push` y `notificationclick` listos.
- [x] **7.5. Componente de instalación (`PwaInstallPrompt.tsx`):**
  - En Android/Chrome: captura `beforeinstallprompt` y muestra botón discreto **"Instalar app"** en `/admin`.
  - En iOS Safari: detecta Safari no-standalone y muestra mini-guía visual (_"Toca Compartir → Agregar a inicio"_).

---

## Fase 8: Notificaciones Web Push (Admin primero)

> **Objetivo:** Que tu mamá reciba una notificación push instantánea en su celular/PC apenas entre una nueva solicitud, usando el estándar abierto **Web Push + VAPID** (gratis y sin Firebase).

### Backend

- [x] **8.1. Agregar dependencia `pywebpush` a `requirements.txt` y `api/requirements.txt`.**
- [x] **8.2. Migración Alembic `0009_push_subscriptions.py`:** *(numerada `0009` tras `0008_reserved_stock.py`)*
  - Tabla `push_subscriptions`: `id`, `user_id` (FK `users.id`, `ON DELETE CASCADE`), `endpoint` (`Text`, único), `p256dh` (`Text`), `auth` (`Text`), `user_agent` (`String(255)`), `is_active` (`Boolean`, default `true`), `created_at`, `last_used_at`.
- [x] **8.3. Servicio `api/app/core/push_service.py`:**
  - Envío con `pywebpush.webpush` usando claves VAPID.
  - Limpieza automática: si el endpoint responde `404` o `410 Gone`, marcar `is_active = False`.
  - Función `notify_admins_new_order(db, order)` con título `"Nueva solicitud #{order_code}"`, cuerpo con nombre del cliente, cantidad de piezas y total, y `url: "/admin?tab=orders&order={order_code}"`.
- [x] **8.4. Router `api/app/routers/push.py`:**
  - `GET /api/v1/push/vapid-public-key`
  - `POST /api/v1/push/subscribe` (`require_admin`)
  - `DELETE /api/v1/push/unsubscribe` (`require_admin`)
  - `POST /api/v1/push/test` (envía push de prueba al dispositivo actual del admin).
- [x] **8.5. Conectar `notify_admins_new_order` dentro de `POST /api/v1/orders`.**

### Frontend

- [x] **8.6. Handlers en `public/sw.js`:**
  - `self.addEventListener("push", ...)`: muestra `registration.showNotification(...)` con ícono de Yaya, badge, vibración y `data.url`.
  - `self.addEventListener("notificationclick", ...)`: enfoca una pestaña existente de `/admin` o abre la URL exacta del pedido.
- [x] **8.7. UI en `/admin` → Configuración (`PushNotificationsCard.tsx`):**
  - Estado actual del permiso (`Activadas`, `Desactivadas`, `Bloqueadas en navegador`, `En iOS requiere instalar la app primero`).
  - Botón **"Activar notificaciones en este dispositivo"** y botón **"Enviar notificación de prueba"**.

---

## Fase 9: Pruebas Integrales, Pulido y Despliegue

- [ ] **9.1. Pruebas de flujo completo de Auth:** login admin, login cliente, registro cliente, vinculación de pedidos anónimos previos, refresh automático tras expirar access token, cierre de sesión.
- [ ] **9.2. Pruebas de Inventario + Pedidos:** producto `in_stock` (descuenta stock y devuelve al cancelar), producto `on_demand` (permite pedir con stock 0 y marca `has_on_demand_items`), producto `out_of_stock` (bloqueado), pedido anónimo con validación obligatoria de nombre/teléfono/correo.
- [ ] **9.3. Pruebas de Correo y WhatsApp:** recepción de correo en admin y cliente, plantillas de WhatsApp en confirmación, `/mi-cuenta` y `/admin` (cliente y proveedor).
- [ ] **9.4. Pruebas de PWA y Push en dispositivo real:** instalación en Android y/o iOS, cierre de app y llegada de notificación push al crear un pedido desde otra ventana, tap en notificación abriendo el pedido exacto.
- [ ] **9.5. Despliegue a Vercel + Neon:** ejecutar migraciones `alembic upgrade head` en Neon, configurar variables de entorno en Vercel (`RESEND_API_KEY`, `VAPID_*`, `JWT_*`), verificar en producción.

---

## Propuestas y Mejoras Sugeridas (Para Validar Antes de Implementar)

Estas mejoras complementan tus ideas sin inflar el alcance y están pensadas específicamente para la operativa de tu mamá:

1. **Vinculación automática de pedidos anónimos al registrarse:** Si una clienta hace un pedido anónimo con `maria@gmail.com` y semanas después decide crear una cuenta con ese mismo correo, sus pedidos anteriores aparecen automáticamente en `/mi-cuenta`.
2. **Botón "Consultar al proveedor por WhatsApp" en `/admin`:** Además de los botones de WhatsApp para responder al cliente, agregar un botón que extrae solo los productos `on_demand` de la solicitud (SKU, nombre, medida y cantidad) para que tu mamá se los envíe directo a su proveedor en un clic.
3. **Nota privada de proveedor en cada producto (`supplier_note`):** Campo visible solo en `/admin` para que tu mamá anote de qué tienda/proveedor saca cada joya o su código interno, sin que el cliente lo vea.
4. **Enlace de seguimiento seguro para pedidos anónimos (`/pedido/YAYA-XXXX?token=...`):** Quien compre sin crear cuenta igual recibe en su correo un enlace directo para ver el estado actualizado de su solicitud (sin exponer datos a terceros).
5. **Devolución automática de stock al cancelar:** Si un pedido con joyas `in_stock` se pasa a estado `Cancelado`, el sistema repone automáticamente las unidades al inventario.
6. **Resend + Web Push estándar (VAPID) en vez de Firebase:** Evita mantener dos sistemas de autenticación/notificaciones separados; todo vive en tu propio FastAPI + PostgreSQL + Neon, 100% gratuito para el volumen de la tienda y más fácil de mantener.

---

## Registro de Cambios Fuera del Roadmap

> Aquí se anotará con fecha cualquier cambio, ajuste o funcionalidad nueva que se agregue fuera de lo planificado arriba.

- **2026-12-17 (Mejoras en `/login` y teléfonos):**
  - Agregado botón de visualizar/ocultar contraseña (ojito) en inicio de sesión, registro y confirmación.
  - Agregado campo **Confirmar contraseña** en el registro de clientes (`/login?mode=register`).
  - Implementada normalización automática de teléfono chileno (`+56`) tanto en frontend (`src/lib/phone.ts`) como en backend (`api/app/core/utils.py` → `normalize_phone_cl`), convirtiendo formatos como `9 1234 5678`, `0912345678`, `56912345678` o `+56 9 1234 5678` a `+56912345678`.
- **2026-12-17 (Fix seguridad y cero flash en `/admin`):**
  - Agregado `src/middleware.ts` para verificar el JWT `yaya_access_token` en el servidor (Edge) antes de renderizar `/admin/*`, redirigiendo al instante a `/` si `role !== "admin"`.
  - Corregida guarda de renderizado en `AdminDashboard.tsx` (`loading || user?.role !== "admin"`) y postergada la carga de catálogo/settings hasta confirmar rol `admin`.
- **2026-12-17 (Mejoras de flujo rápido con proveedor en `/admin`):**
  - Migración `0006_supplier_fields.py`: agregados `supplier_name`, `supplier_sku` y `supplier_url` en `products` (privados solo para `/admin`).
  - En `ProductFormModal.tsx`: campos separados para **Nombre proveedor**, **SKU en proveedor** y **Link tienda proveedor**, además de nota adicional.
  - En `AdminDashboard.tsx`: botón de copiar SKU en 1 clic junto al SKU de Yaya, pills copiables para `Prov` y `SKU Prov`, y botón **Abrir tienda** en ventana nueva.
- **2026-12-17 (Stock físico vs reservado + pulido UX de Fase 3):**
  - Migración `0008_reserved_stock.py`: separado stock físico (`stock`) de stock reservado (`reserved_stock`) y `available_stock = max(0, stock - reserved_stock)`. Al crear una solicitud se reserva stock sin descontar el físico hasta que el pedido se marque `completed`; al cancelar se libera `reserved_stock`.
  - Corregida revalidación de caché multi-slug y `no-store` en desarrollo (`src/lib/catalog.ts`) para que vitrina, carrito y checkout reflejen exactamente el mismo stock disponible.
  - En `ProductActions.tsx`: reemplazado `"Quedan 0 disponibles"` por `"Bajo pedido · sujeto a confirmación con proveedor"` en piezas `on_demand`.
  - Compactados `/checkout` (botón **Enviar solicitud** visible en primera vista en columna de resumen) y `/pedido/[orderCode]` (layout de 2 columnas, pasos numerados `1`–`6` y datos del cliente ordenados por fila).
- **2026-12-17 (Portal `/mi-cuenta` adelantado + vinculación en login):**
  - Restaurado botón prominente **Volver a la tienda** junto al botón de WhatsApp en `/pedido/[orderCode]`.
  - Extendida la vinculación automática de solicitudes anónimas también al iniciar sesión (`POST /api/v1/auth/login`) cuando `role === "customer"`, además del registro.
  - Adelantada e implementada **Fase 6** (`/mi-cuenta`, enlace desde `NavbarAuthButton.tsx` y redirección post-login para clientes).
- **2026-12-17 (Pulido UX de `/mi-cuenta` y Navbar):**
  - `/mi-cuenta` en móvil: barra inferior (En curso · Historial · Mis datos · Más) + **bottom sheet** con Panel Admin (si aplica), Volver a la tienda y Cerrar sesión.
  - `NavbarAuthButton.tsx`: el nombre dejó de ser el enlace; ahora hay un botón explícito **Panel Admin** (admin → `/admin`) o **Mi panel** (cliente → `/mi-cuenta`) más el icono de cerrar sesión.
  - Tarjetas de pedido con jerarquía: borde y sombra, cabecera con fondo diferenciado (código, estado, total) y cuerpo blanco separado con los productos.
- **2026-12-17 (Rediseño Dashboard PC + cards de `/mi-cuenta`):**
  - En PC, `/mi-cuenta` ahora usa el mismo layout tipo Dashboard que `/admin` (header superior + sidebar izquierdo fijo, eliminando las píldoras superiores).
  - Card de pedido mejorada: botón **Copiar ID** junto al código, tag **Recibida** en verde, eliminado tag redundante `"Incluye bajo pedido"`, **Fecha:** en negrita y descripción alineadas a la izquierda, **Total** destacado en magenta/vino en la esquina inferior derecha y botones **WhatsApp** + **Seguimiento** en una sola línea.
- **2026-12-18 (Pulido UX en `AdminOrdersPanel.tsx` y `orderStatus.ts`):**
  - Reemplazado `<select>` nativo en "Actualizar estado" por selector visual en cuadrícula con colores semánticos.
  - Al guardar cambio de estado, el modal de detalle se cierra automáticamente.
  - Barra de filtros de pedidos convertida en cuadrícula pegada a ancho completo (`grid-cols-2/4/8`) con conteo y color distintivo por cada estado.
- **2026-12-18 (Soporte SMTP Gmail en `email_service.py`):**
  - Agregado `EMAIL_PROVIDER=smtp` con `smtplib` (Gmail App Password) junto a `resend` y `console` en `config.py`, `email_service.py` y `.env.example`, permitiendo enviar correos reales a cualquier cliente sin dominio propio.
- **2026-12-18 (Sugerencia de instalación PWA en bottom sheet):**
  - Nuevo `PwaInstallSheet.tsx` montado en `layout.tsx`: a los 2 segundos de entrar al sitio sale desde abajo un bottom sheet con esquinas superiores redondeadas y colores Yaya (vino/acento/oro) para instalar la app (1 toque en Android/Chrome, 3 pasos ilustrados en iOS Safari y aviso para navegadores embebidos IG/WhatsApp); sin regla de 7 días y oculto en `/checkout`, `/login` y modo standalone.
- **2026-12-18 (Auto-renovación silenciosa de suscripción Push):**
  - Agregado `AdminPushSync.tsx` en `AdminDashboard.tsx`: si `Notification.permission === "granted"`, verifica la suscripción actual al entrar a `/admin`, la recrea si se perdió por borrado de caché y la re-sincroniza con `POST /api/v1/push/subscribe`.
  - Agregado handler `pushsubscriptionchange` en `public/sw.js` para rotación en segundo plano.
- **2026-12-18 (Web Push habilitado también para clientes):**
  - Endpoints `/v1/push/subscribe`, `/unsubscribe` y `/test` abiertos a cualquier usuario autenticado (`get_current_user`).
  - Agregado `notify_customer_order_status` en `push_service.py` y conectado en `PATCH /v1/admin/orders/{id}/status` para notificar en tiempo real al cliente cuando cambia el estado de su solicitud.
  - Conectado `PushNotificationsCard` (`variant="customer"`) y `AdminPushSync` en `/mi-cuenta` (pestaña **Mis datos**).
