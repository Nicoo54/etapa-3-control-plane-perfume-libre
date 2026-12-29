# Perfume Libre · Control Plane

Panel de administración centralizado (Etapa 3 — [Proyecto IAW 2026](https://iaw-2026.github.io/proyecto/), Tipo C: Marketplace) para la gestión operativa unificada del ecosistema **Perfume Libre**.

- **Deploy en Vercel:** https://control-plane-perfume-libre.vercel.app/
- **Enunciado:** <https://iaw-2026.github.io/proyecto/>

> **Nota de diseño:** Por la naturaleza operativa de la aplicación (panel de administración con tablas densas, filtros, auditoría de eventos y gestión de usuarios/catálogo), se priorizó la vista de escritorio (PC) por sobre la vista móvil para ofrecer una mejor legibilidad y agilidad en las tareas administrativas.

## Funcionalidades principales

- **Resumen operativo y alertas:** estado de servicios, métricas globales y monitoreo de anomalías.
- **Gestión de usuarios:** listado, detalle por perfil, activación/desactivación y cambio de rol.
- **Catálogo y órdenes:** búsqueda, paginación por URL, moderación de publicaciones y resolución de disputas/reembolsos.
- **Moderación y auditoría:** revisión de reportes de reseñas y registro persistente de acciones en PostgreSQL (Prisma).

## Acceso (tipos de usuario)

- **Administrador (`ADMIN`):** único rol habilitado para operar el panel. Se autentica mediante **Clerk** y requiere tener configurado en sus metadatos públicos `{ "rol": "ADMIN" }` (los usuarios sin ese permiso son redirigidos a `/unauthorized`).
  - **Email:** `admin+clerk_test@iaw.com`
  - **Contraseña:** `iawuser#`
  - **Código de verificación (si Clerk lo solicita):** `424242`

## Modo de operación (Offline / Online)

Actualmente el panel opera con **`USE_REAL_API=false` (modo offline con datos mock precargados)** para catálogo, órdenes, métricas y moderación. El motor de **alertas (`/alertas`)** ejecuta su lógica real de detección de anomalías calculada sobre esos datos.

Las siguientes funcionalidades operan **online**:

- **Autenticación y gestión de usuarios:** mediante **Clerk** (inicio de sesión, verificación de rol `ADMIN`, listado, suspensión y cambio de roles).
- **Registro de auditoría (`/auditoria`):** persistencia y consulta en **PostgreSQL (Neon)** mediante **Prisma** cuando `DATABASE_URL` está configurada.

## Funcionamiento de las acciones administrativas

Todas las acciones se ejecutan mediante Server Actions protegidas con `requireAdmin()` y validación Zod, registrando cada operación en el **Audit Log** (`SUCCESS` / `FAILED`) y revalidando las rutas afectadas:

- **Moderación (`/moderacion`):** desestimar, ocultar o eliminar reseñas (`RECHAZAR`, `OCULTAR`, `ELIMINAR`). Con `USE_REAL_API=true` envía `PATCH /api/admin/reportes/:id` a Feedback App; en modo mock marca el reporte como `"resuelto"` en memoria.
- **Órdenes (`/ordenes`):** cancelar o forzar reembolso (`cancelar`, `reembolsar`; `activar` está implementado en la DAL). Con `USE_REAL_API=true` envía `POST /api/admin/ordenes/:id/{accion}` a Buyer App; en modo mock registra el Audit Log sin mutar la lista mock.
- **Productos (`/productos`):** pausar/reanudar y eliminar publicaciones. Con `USE_REAL_API=true` envía `PATCH` o `DELETE /api/admin/productos/:id` a Seller App; en modo mock actualiza el estado en memoria (`"pausado"`, `"activo"` o `"borrado"`).
- **Usuarios (`/usuarios`):** promover/quitar rol (`ADMIN` / `USER`) y suspender/reactivar cuentas. Opera siempre directo contra **Clerk** (`updateUserMetadata`, `banUser`, `unbanUser`).

## Ejecución local

1. Copiar `.env.example` a `.env` y completar las claves de Clerk y `DATABASE_URL` (para funcionamiento offline con datos precargados, mantener `USE_REAL_API=false`).
2. Instalar dependencias y levantar el servidor:
   ```bash
   pnpm install
   pnpm dev
   ```
