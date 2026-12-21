# Perfume Libre · Control Plane

Panel de administración centralizado (Etapa 3 — [Proyecto IAW 2026](https://iaw-2026.github.io/proyecto/), Tipo C: Marketplace) para la gestión operativa unificada del ecosistema **Perfume Libre**.

- **Deploy en Vercel:** https://etapa-3-control-plane-perfume-libre-ms69wuphg-nicoo54s-projects.vercel.app/
- **Enunciado:** <https://iaw-2026.github.io/proyecto/>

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

## Ejecución local

1. Copiar `.env.example` a `.env` y completar las claves de Clerk y `DATABASE_URL` (para funcionamiento offline con datos precargados, mantener `USE_REAL_API=false`).
2. Instalar dependencias y levantar el servidor:
   ```bash
   pnpm install
   pnpm dev
   ```
