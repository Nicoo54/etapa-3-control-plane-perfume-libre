# Auditoría Técnica y de Seguridad — Control Plane (Perfume Libre)

**Alcance evaluado:** Código fuente del repositorio `etapa-3-control-plane-perfume-libre` (Next.js `16.2.9`, React `19.2.4`, TypeScript `5`, `@clerk/nextjs` `7.7.3`, configuración local, `API_CONTRACTS.md`, `proxy.ts`, `app/`, `components/` y `lib/`).  
**Verificaciones ejecutadas en sesión:** Lectura completa del código y ejecución de `npx tsc --noEmit` (0 errores) y `npm run lint` (falló con código 1: 8 errores, 10 advertencias).  
**Nota de alcance:** Los repositorios externos de microservicios (`Buyer`, `Seller`, `Shipping`, `Feedback`, `Payments`) y la configuración del Dashboard de Clerk no están presentes en este workspace; los puntos dependientes de ellos se indican explícitamente como **Por verificar**.

---

## 1. Resumen ejecutivo

**Estado general:** El proyecto cumple la función de prototipo visual/navegable con datos mock, pero **no es apto para producción ni para operar con `USE_REAL_API=true`**. Presenta fallos críticos en la frontera de autenticación/autorización, incoherencias graves entre el código y `API_CONTRACTS.md`, y ausencia total de pruebas, observabilidad y validación de entradas.

**Nivel de riesgo global:** **CRÍTICO**

**5 puntos clave de la auditoría:**
1. **Bypass trivial de autorización en `proxy.ts` y Server Actions desprotegidas:** `proxy.ts` permite evadir el control de acceso mediante un query parameter (`?/unauthorized`), y todas las mutaciones administrativas (`"use server"`) carecen de verificación de sesión y rol en el servidor.
2. **Sistema roto en modo real (`USE_REAL_API=true`) con fallback silencioso a mocks:** Existen URLs mal construidas (doble `/api/`), omisión del header `x-api-key` en múltiples endpoints, una condición booleana invertida (`!usarApiReal` en detalle de usuario), referencia a un `PAYMENTS_API_URL` inexistente en `.env.example`, y caída silenciosa a datos ficticios cuando un servicio falla.
3. **Cálculo de roles inseguro y contradictorio (`extraerRol`):** Se infiere el rol del usuario parseando el prefijo de su email (`admin@...`, `seller@...`) en lugar de leer `publicMetadata.role`, contradiciendo a `proxy.ts` y a `cambiarRolUsuario`.
4. **Deuda técnica y bugs visibles en capas de UI y API:** Código muerto (`lib/api/metricas.ts`, `clerkClient` en `proxy.ts`), acciones destructivas sin confirmación ni manejo de errores en cliente, `eslint` fallando con 8 errores (incluyendo `react-hooks/set-state-in-effect` en `SystemStatusWidget`), y lockfiles duplicados (`package-lock.json` y `pnpm-lock.yaml`).
5. **Escalabilidad y observabilidad nulas:** Sin paginación real en usuarios (`getUserList()` sin parámetros), búsquedas sin debounce que disparan SSR por tecla, timeouts ausentes en casi todos los `fetch`, sin *audit log* de acciones administrativas y 0 pruebas automatizadas.

---

## 2. Vulnerabilidades y seguridad

### 2.1 Server Actions administrativas sin autenticación ni autorización
- **Severidad:** Crítica
- **Ubicación:**
  - `lib/api/usuarios.ts` (`obtenerUsuarios`, `obtenerDetalleUsuario`, `cambiarRolUsuario`, `toggleEstadoUsuario`, `banearUsuario`, `desbanearUsuario`)
  - `lib/api/ordenes.ts` (`obtenerOrdenes`, `obtenerDetalleOrden`, `cancelarOrden`, `reembolsarOrden`, `activarOrden`)
  - `lib/api/productos.ts` (`obtenerProductos`, `obtenerDetalleProducto`, `toggleEstadoProducto`, `borrarProducto`)
  - `lib/api/moderacion.ts` (`obtenerReportesPendientes`, `obtenerDetalleReporte`, `ejecutarModeracion`)
  - `lib/api/dashboard.ts` (`obtenerEstadoServicios`, `obtenerMetricasGlobales`)
  - `app/(dashboard)/moderacion/[id]/page.tsx` (líneas 50–61: `handleRechazar`, `handleOcultar`, `handleEliminar`)
- **Evidencia concreta:** Todos los archivos en `lib/api/*` (excepto `alertas.ts` y `metricas.ts`) comienzan con `"use server"`, pero **ninguna** función invoca `auth()` de `@clerk/nextjs/server` ni valida que el llamador sea administrador antes de ejecutar acciones en Clerk o en los microservicios.
- **Riesgo/Impacto real:** En Next.js App Router, cada Server Action exportada y utilizada expone un endpoint HTTP `POST` invocable directamente. Confiar solo en el `proxy.ts` (que además es evadible, ver hallazgo 2.2) permite a un atacante ejecutar `cambiarRolUsuario(suId, "admin")`, banear usuarios, forzar reembolsos, cancelar órdenes o eliminar productos arbitrariamente. Asimismo, marcar funciones de solo lectura (`obtenerUsuarios`, `obtenerOrdenes`, etc.) con `"use server"` las expone innecesariamente como endpoints RPC públicos.
- **Cómo corregirlo:**
  1. Crear una capa centralizada `lib/auth/require-admin.ts` con `import "server-only"` y validarla al inicio de **cada** Server Action.
  2. Reemplazar `"use server"` por `import "server-only"` en las funciones que solo consumen Server Components.

```ts
// lib/auth/require-admin.ts
import "server-only";
import { auth, clerkClient } from "@clerk/nextjs/server";

export async function requireAdmin(): Promise<{ userId: string }> {
  const { userId, sessionClaims } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const claimRole = (sessionClaims?.metadata as { role?: string } | undefined)?.role;
  if (claimRole === "admin") return { userId };

  // Verificación autoritativa si el claim no está presente en el token
  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  if (user.publicMetadata?.role !== "admin") {
    throw new Error("Forbidden");
  }
  return { userId };
}
```

---

### 2.2 Bypass de autorización en `proxy.ts` por evaluación insegura de `req.url`
- **Severidad:** Crítica
- **Ubicación:** `proxy.ts` (líneas 8–21)
- **Evidencia concreta:**
  ```ts
  const rol = (sessionClaims?.metadata as any)?.role || "invitado";

  if (rol !== "admin" && !req.url.includes("/unauthorized")) {
    const unauthorizedUrl = new URL("/unauthorized", req.url);
    return NextResponse.redirect(unauthorizedUrl);
  }
  ```
- **Riesgo/Impacto real:**
  - `req.url` contiene la URL completa, incluyendo query string. Cualquier usuario autenticado sin rol `admin` puede acceder a `/dashboard`, `/usuarios`, `/ordenes` o invocar Server Actions simplemente añadiendo `?/unauthorized` o `?next=/unauthorized` (ej. `https://app/usuarios?/unauthorized`), ya que `req.url.includes("/unauthorized")` devolverá `true`.
  - **Por verificar:** En Clerk, `sessionClaims.metadata` no viene incluido en el JWT por defecto a menos que se haya configurado un *Session Token* personalizado (`{"metadata": "{{user.public_metadata}}"}`) en el Dashboard de Clerk. Si no está configurado, incluso un admin real tendrá `rol === "invitado"` y quedará bloqueado en `/unauthorized`.
- **Cómo corregirlo:** Comparar únicamente `req.nextUrl.pathname`:
  ```ts
  const pathname = req.nextUrl.pathname;
  if (rol !== "admin" && pathname !== "/unauthorized") {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }
  ```
  Y mantener la autorización definitiva en el DAL / Server Actions (Next.js 16 recomienda usar `proxy.ts` solo para redirecciones optimistas).

---

### 2.3 Autorización e identidad derivadas del email del usuario (`extraerRol`)
- **Severidad:** Alta
- **Ubicación:** `lib/utils.ts` (líneas 17–39) y `lib/api/usuarios.ts` (líneas 72, 161, 165–195)
- **Evidencia concreta:** `extraerRol(email)` asigna `"Admin"`, `"Vendedor"`, `"Soporte"` o `"Comprador"` analizando el prefijo del email (`match(/^([^+\s@]+)/)`). Sin embargo, `cambiarRolUsuario()` (`lib/api/usuarios.ts:265`) escribe el rol en `user.publicMetadata.role`.
- **Riesgo/Impacto real:**
  - **Suplantación lógica en UI y fallo funcional:** Un atacante o usuario común que registre `admin@ejemplo.com` o `moderador@gmail.com` figura como `"Admin"` en el listado y detalle de usuarios. A la inversa, un administrador legítimo con email `juan.perez@empresa.com` figura como `"Comprador"`.
  - En `obtenerDetalleUsuarioReal()`, el panel decide si consultar endpoints de Comprador o Vendedor usando ese rol ficticio en lugar de la fuente real, ocultando métricas legítimas.
- **Cómo corregirlo:** Leer `user.publicMetadata?.role` para roles administrativos y determinar si un usuario actúa como comprador o vendedor consultando los endpoints correspondientes (manejando el `404` documentado en `API_CONTRACTS.md` §§ 1.2, 2.2, 4.2, 4.6). Eliminar `extraerRol`.

---

### 2.4 Omisión de autenticación (`x-api-key`) hacia microservicios externos
- **Severidad:** Alta
- **Ubicación:**
  - `lib/api/ordenes.ts`: `obtenerOrdenes` (línea 61) y `obtenerDetalleOrden` (línea 81)
  - `lib/api/usuarios.ts`: `obtenerDetalleUsuarioReal` (líneas 167, 171, 182, 186)
- **Evidencia concreta:** `API_CONTRACTS.md` exige `x-api-key` en todos los endpoints `/api/admin/*`. Sin embargo, las llamadas `fetch` en las líneas citadas no envían el objeto `headers` con `x-api-key`. Además, en `dashboard.ts` y `productos.ts`, si falta la variable de entorno se envía `"x-api-key": ""`.
- **Riesgo/Impacto real:** En modo real, las peticiones fallarán con `401`/`403` (o, **Por verificar**, si los microservicios no validan `x-api-key` cuando falta, estarían exponiendo datos de administración sin autenticación). Al fallar, el sistema además cae en datos mock falsos.
- **Cómo corregirlo:** Crear un cliente `fetchAdminApi(service, path, init)` que valide que la `API_KEY` exista antes de ejecutar y adjunte `x-api-key` de forma obligatoria en todas las peticiones.

---

### 2.5 Degradación silenciosa a datos Mock cuando `USE_REAL_API=true` (y condición invertida)
- **Severidad:** Alta
- **Ubicación:** `lib/api/dashboard.ts` (145–157), `lib/api/ordenes.ts` (65–68, 86–89), `lib/api/productos.ts` (118–121, 171–174), `lib/api/moderacion.ts` (107–110, 157–160), `lib/api/usuarios.ts` (85–88, **137–150**)
- **Evidencia concreta:**
  - En todos los módulos de lectura, si `USE_REAL_API === "true"` y la API falla (excepción de red o `!res.ok`), la función captura el error y devuelve datos mock (`1.248` usuarios, `ord_101`, `rep_101`, etc.).
  - En `lib/api/usuarios.ts:137`, la condición está invertida: `if (!usarApiReal) { return await obtenerDetalleUsuarioReal(id); }`, por lo que con `USE_REAL_API=true` **siempre** devuelve datos mock.
- **Riesgo/Impacto real:** En un panel administrativo crítico, presentar datos ficticios indistinguibles de los reales ante una caída de red o error 500 induce a decisiones operativas erróneas (p. ej. asumir que no hay reportes o ver métricas falsas).
- **Cómo corregirlo:** Cuando `USE_REAL_API === "true"`, **prohibir** el fallback a mocks: validar `res.ok`, propagar errores explícitos y renderizar un `error.tsx` en Next.js con opción de reintento. Corregir `if (!usarApiReal)` a `if (usarApiReal)` en `lib/api/usuarios.ts:137`.

---

### 2.6 Falta de validación de entradas y construcción insegura de URLs (Path/Query Injection)
- **Severidad:** Media
- **Ubicación:**
  - `lib/api/ordenes.ts` (líneas 62, 82, 212, 236, 264)
  - `lib/api/productos.ts` (líneas 109, 162, 189, 217)
  - `lib/api/moderacion.ts` (líneas 96, 146, 175)
  - `lib/api/usuarios.ts` (líneas 167, 171, 182, 186, 250)
  - `app/(dashboard)/ordenes/page.tsx:35`, `productos/page.tsx:26`, `moderacion/page.tsx:29`
- **Evidencia concreta:** Parámetros provenientes de URL (`id`, `q`, `estado`, `motivo`, `page`) y argumentos de Server Actions (`decision`, `nuevoRol`) se interpolan directamente en URLs sin `encodeURIComponent` ni `URLSearchParams`, y sin validación en runtime (ej. `zod`). `parseInt(resolvedParams?.page || "1", 10)` no valida `NaN` ni números negativos.
- **Riesgo/Impacto real:** Un parámetro manipulado (`id = "../otro-recurso"`, `q = "a&admin=true"`) puede alterar el enrutamiento o los parámetros enviados a los microservicios (Path Traversal / HTTP Parameter Pollution). En Server Actions, los tipos de TypeScript desaparecen en runtime, permitiendo enviar valores fuera de los enums esperados.
- **Cómo corregirlo:** Validar todos los inputs con esquemas `zod` (IDs, enums, `page >= 1`, `limit` acotado) y construir URLs mediante `new URL(path, baseUrl)` + `url.searchParams.set(...)` + `encodeURIComponent(id)`.

---

### 2.7 Renderizado de `imagenUrl` externas no validadas con `<img>` nativo
- **Severidad:** Media
- **Ubicación:** `app/(dashboard)/ordenes/[id]/page.tsx:186-190` y `app/(dashboard)/productos/[id]/page.tsx:87-91`
- **Evidencia concreta:** Se pasa `item.imagenUrl` y `prod.imagenUrl` directo a `<img src={...} />` sin verificar esquema (`https://`) ni usar `next/image` con `remotePatterns` en `next.config.ts`.
- **Riesgo/Impacto real:** Posible fuga de IP/referers hacia orígenes arbitrarios controlados por vendedores (tracking pixels o llamadas a redes internas desde el navegador del admin) y degradación de LCP.
- **Cómo corregirlo:** Validar que la URL pertenezca a dominios permitidos con esquema `https:` y usar `<Image />` de `next/image` declarando `images.remotePatterns` en `next.config.ts`.

---

### 2.8 Secretos, configuración de entorno incompleta y variables huérfanas
- **Severidad:** Media
- **Ubicación:** `.env`, `.env.example`, `lib/api/dashboard.ts:32`, `lib/api/ordenes.ts:236, 239`
- **Evidencia concreta:**
  - `.env` está correctamente excluido en `.gitignore` y no está trackeado actualmente (`git ls-files .env` vacío), aunque **Por verificar** si estuvo expuesto en commits anteriores del historial de git. Contiene claves de prueba de Clerk (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY`).
  - El código usa `PAYMENTS_API_URL` y `PAYMENTS_API_KEY`, pero **no existen en `.env.example` ni en `.env`** (ni en `API_CONTRACTS.md`).
  - `.env` define `BUYER_API_URL=https://.../api/` con barra final, y `.env.example` termina en `/api`, provocando URLs inválidas al concatenar `/api/admin/...` (ver 3.1).
- **Riesgo/Impacto real:** Fallos inmediatos en tiempo de ejecución (`undefined/api/admin/payments/...`) al activar `USE_REAL_API=true`.
- **Cómo corregirlo:** Validar las variables requeridas al arranque con `zod` en un módulo `lib/env.ts` (fallando rápido si `USE_REAL_API=true` y falta alguna clave), y unificar `.env.example` y `API_CONTRACTS.md`.

---

### 2.9 Ausencia de cabeceras de seguridad HTTP en `next.config.ts`
- **Severidad:** Baja
- **Ubicación:** `next.config.ts` (líneas 1–7)
- **Evidencia concreta:** `nextConfig` está vacío. No define `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` ni `Content-Security-Policy`.
- **Riesgo/Impacto real:** Sin cabeceras de protección (salvo que la plataforma de despliegue las agregue — **Por verificar**), el panel administrativo queda expuesto a clickjacking si se embebe en un `<iframe>`.
- **Cómo corregirlo:** Configurar `async headers()` en `next.config.ts` con `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `Permissions-Policy`.

---

### 2.10 Silenciamiento de errores en mutaciones y ausencia de Audit Log
- **Severidad:** Baja
- **Ubicación:** `lib/api/ordenes.ts` (218–221, 270–273), `lib/api/productos.ts` (197–199, 224–226), `lib/api/moderacion.ts` (174–187), `lib/api/usuarios.ts` (316–318, 328–330)
- **Evidencia concreta:** Varias Server Actions destructivas no comprueban `res.ok` (ej. `ejecutarModeracion`, `toggleEstadoProducto`, `borrarProducto`), capturan excepciones haciendo solo `console.error(...)` y no informan el fallo al cliente (`ejecutarModeracion` incluso redirige a `/moderacion` tras un fallo). No existe registro de auditoría de quién ejecutó qué acción administrativa.
- **Riesgo/Impacto real:** Falsos positivos visuales (el admin cree que moderó/borró/canceló cuando falló) e imposibilidad de auditar incidentes internos.
- **Cómo corregirlo:** Devolver un contrato uniforme `{ ok: true } | { ok: false, error: string }`, verificar `res.ok` en toda petición, solo ejecutar `redirect`/`revalidatePath` si la mutación tuvo éxito y emitir logs estructurados con `{ actorUserId, action, targetId, timestamp }`.

---

## 3. Patrones y anti-patrones de arquitectura y código

### 3.1 Divergencia severa entre la capa `lib/api/*` y `API_CONTRACTS.md` (Acoplamiento frágil)
- **Severidad:** Alta
- **Ubicación:** `API_CONTRACTS.md`, `.env.example`, `lib/api/*.ts`
- **Evidencia concreta:**
  - **Doble `/api` en URLs:** `.env.example` define `*_API_URL=https://.../api`, pero `dashboard.ts`, `ordenes.ts:62`, `productos.ts`, `moderacion.ts` y `usuarios.ts` vuelven a prefijar `/api/admin/...` (resultando en `.../api/api/admin/...`). En contraste, `ordenes.ts:82, 212, 264` usa `/admin/ordenes/...` (sin `/api` extra) y `dashboard.ts:27-35` usa `/health`.
  - **Inconsistencia de esquemas JSON:** `API_CONTRACTS.md` envuelve varias respuestas en arrays de 1 elemento (`[ { ... } ]` en §§ 1.2, 1.3, 1.4, 2.1, 4.1, 4.2, 4.4, 4.6), mientras otras son objetos planos (§§ 1.1, 2.3, 2.4, 4.3). El código consume arrays en `usuarios.ts:176, 191` (`(await res.json())[0]`), pero objetos en `ordenes.ts:64`, `dashboard.ts:129-131` y `moderacion.ts:155`.
  - **Endpoint de reembolso incompatible:** `API_CONTRACTS.md` § 1.7 define `POST /api/admin/ordenes/:id/reembolsar` en Buyer App; `ordenes.ts:236` llama a `PAYMENTS_API_URL/api/admin/payments/${id}/refund`.
  - **Valores centinela en query strings:** Se envían `?estado=todos`, `?motivo=todos`, `?estadoPago=todos`, `?estadoEnvio=todos` literalmente cuando no hay filtro activo.
- **Riesgo/Impacto real:** Falla garantizada al integrar con los microservicios reales. Cada desarrollador asume convenciones distintas de base URL y formato de respuesta.
- **Cómo corregirlo:** Convención única: `*_API_URL` como origen base (`https://servicio.vercel.app`) o siempre con `/api` sin barra final, validada con un único helper HTTP + esquemas `zod` por endpoint para parsear y detectar contratos rotos inmediatamente.

---

### 3.2 Código muerto, módulos duplicados y estado huérfano
- **Severidad:** Media
- **Ubicación:**
  - `lib/api/metricas.ts` (módulo completo sin usar, con `obtenerMetricasGlobales` duplicada respecto a `lib/api/dashboard.ts`)
  - `lib/api/usuarios.ts:309-331` (`banearUsuario` y `desbanearUsuario` duplican `toggleEstadoUsuario` y no se usan)
  - `proxy.ts:4-6` (`clerkClient` instanciado y sin uso)
  - `components/layout/Sidebar.tsx:7-11, 39-46` (4 iconos importados sin uso y propagación del query param `?rango=` que ninguna página lee)
  - `app/(dashboard)/productos/[id]/page.tsx:13, 17` (`Box`, `DollarSign` sin uso)
- **Evidencia concreta:** Confirmado por lectura directa y por `npm run lint` (10 warnings y múltiples definiciones muertas).
- **Riesgo/Impacto real:** Aumenta la carga cognitiva, confunde sobre cuál es la implementación real (`metricas.ts` vs `dashboard.ts`) y genera errores de mantenimiento.
- **Cómo corregirlo:** Eliminar `lib/api/metricas.ts`, `banearUsuario`/`desbanearUsuario`, `clerkClient` de `proxy.ts`, la lógica huérfana de `?rango=` en `Sidebar.tsx` y los imports sin usar.

---

### 3.3 Estado global en memoria mutado en mocks (`let mockReportes`, `let mockProductos`)
- **Severidad:** Media
- **Ubicación:** `lib/api/moderacion.ts:33`, `lib/api/productos.ts:31`
- **Evidencia concreta:** Arrays globales mutados en el servidor (`mockReportes[repIndex].estado = "resuelto"`), mientras `ordenes.ts` crea un array nuevo en cada llamada y no muta nada al cancelar/reembolsar.
- **Riesgo/Impacto real:** En despliegues serverless (Vercel), la memoria no se comparte entre invocaciones o instancias, causando comportamiento errático en modo demo/QA y disparando errores ESLint (`prefer-const`).
- **Cómo corregirlo:** Tratar el modo mock como un adaptador explícito e inmutable o usar almacenamiento efímero consciente de sus límites solo en desarrollo local.

---

### 3.4 Mezcla de responsabilidades e inconsistencia de UX en acciones destructivas
- **Severidad:** Media
- **Ubicación:**
  - `lib/api/moderacion.ts:196-197` (`ejecutarModeracion` ejecuta `redirect("/moderacion")` dentro de la capa API)
  - `components/ordenes/OrdenAcciones.tsx` y `components/productos/ProductoAcciones.tsx` vs `app/(dashboard)/moderacion/[id]/page.tsx`
- **Evidencia concreta:**
  - `lib/api/moderacion.ts` mezcla llamadas `fetch` con navegación de UI (`redirect`).
  - Los componentes `*Acciones.tsx` llaman a Server Actions que devuelven `{ success, error }` (`cambiarRolUsuario`, `reembolsarOrden`), pero ignoran el resultado por completo sin mostrar feedback visual.
  - "Forzar Reembolso", "Cancelar Orden" y "Eliminar" producto se ejecutan en un solo clic desde un `DropdownMenuItem`, sin modal de confirmación (`AlertDialog`), mientras que moderación sí exige confirmación.
- **Riesgo/Impacto real:** Alto riesgo de error humano (reembolsar o borrar un producto por un clic accidental en un menú desplegable) y falta de transparencia si la operación falla.
- **Cómo corregirlo:** Mover `redirect` al componente/página llamadora, exigir `AlertDialog` para acciones irreversibles/financieras y estandarizar el manejo de `{ ok, error }` con notificaciones en cliente.

---

### 3.5 Bugs puntuales de código, UI y lint que impiden `npm run lint` limpio
- **Severidad:** Media
- **Ubicación:**
  - `components/dashboard/SystemStatusWidget.tsx:28-32` (`react-hooks/set-state-in-effect`: `fetchStatus()` llama a `setLoading(true)` síncronamente dentro de `useEffect`, y carece de `try/finally` si la acción falla)
  - `components/productos/ProductoAcciones.tsx:63-64` (`className="w-5\n      0"` rompe la clase Tailwind `w-50`)
  - `app/(dashboard)/productos/page.tsx:83-85` (renderiza texto literal `"IMG"` ignorando `prod.imagenUrl`)
  - `app/(dashboard)/moderacion/page.tsx:107` y `[id]/page.tsx:109` (`react/no-unescaped-entities`)
  - `proxy.ts:15` (`@typescript-eslint/no-explicit-any`)
  - `package-lock.json` + `pnpm-lock.yaml` coexistiendo en la raíz.
- **Evidencia concreta:** `npm run lint` terminó con código de salida `1` (8 errores, 10 advertencias).
- **Riesgo/Impacto real:** Bloquea pipelines de CI que ejecuten lint, introduce bugs visuales (`w-50` roto, `"IMG"` hardcodeado) y puede dejar spinners colgados en `SystemStatusWidget` ante errores de red.
- **Cómo corregirlo:** Corregir los 8 errores de ESLint (en `SystemStatusWidget`, inicializar `loading` en `true` y evitar `setLoading(true)` síncrono en el montaje inicial, envolviendo la llamada asíncrona en `try/finally`), unificar a un solo gestor de paquetes (eliminar el lockfile sobrante) y añadir `lint` + `tsc --noEmit` al flujo de CI.

---

## 4. Rendimiento, escalabilidad y mantenibilidad

### 4.1 Paginación rota en Usuarios y SSR sin debounce en todos los buscadores
- **Severidad:** Alta
- **Ubicación:** `lib/api/usuarios.ts:60`, `app/(dashboard)/usuarios/page.tsx:25-33`, `components/usuarios/BuscadorUsuarios.tsx`, `components/ordenes/FiltrosOrdenes.tsx`, `components/productos/FiltrosProductos.tsx`, `components/moderacion/FiltrosModeracion.tsx`
- **Evidencia concreta:**
  - `client.users.getUserList()` se invoca sin `limit`, `offset` ni `query`; posteriormente la página filtra el subconjunto recibido en memoria (`usuarios.filter(...)`). (**Por verificar:** el límite por defecto de `getUserList()` en `@clerk/nextjs` `7.7.3` suele ser 10 registros, lo que ocultaría al resto de usuarios de la plataforma).
  - Todos los inputs de búsqueda (`onChange`) llaman inmediatamente a `router.replace(...)` en cada pulsación de tecla sin debounce.
- **Riesgo/Impacto real:** Búsqueda incompleta/rota en cuanto haya más de una página de usuarios en Clerk, y tormenta de peticiones SSR + llamadas a Clerk/microservicios por cada palabra tipeada.
- **Cómo corregirlo:** Delegar `query`, `limit` y `offset` a `client.users.getUserList({ query, limit, offset })` con paginación en `UsuariosPage`, y añadir un debounce de ~300ms en los componentes de filtro antes de llamar a `router.replace`. También usar `encodeURIComponent` al construir los `<Link href=...>` de paginación en `ordenes`, `productos` y `moderacion`.

---

### 4.2 Motor de alertas (`lib/api/alertas.ts`) incompleto y no escalable
- **Severidad:** Media
- **Ubicación:** `lib/api/alertas.ts` (líneas 16–112), `app/(dashboard)/alertas/page.tsx`
- **Evidencia concreta:** En cada carga de `/alertas` (`force-dynamic`), descarga hasta 100 órdenes, 100 productos y 100 reportes en paralelo y los procesa en memoria (incluyendo un `.find()` dentro de un `.forEach()` en línea 93). Además, ignora cualquier registro más allá del elemento 100 y la regla de compradores bot mencionada en `roadmap.md` línea 54 no está implementada.
- **Riesgo/Impacto real:** Falsa sensación de seguridad (las anomalías en la posición >100 nunca generan alertas), alta latencia en cada recarga y ausencia de estado persistente (no se pueden reconocer/silenciar alertas).
- **Cómo corregirlo:** Mover la detección de anomalías a endpoints agregados en cada microservicio o a un job/cron periódico persistido, en lugar de recalcularlo en tiempo real en el SSR limitado a 100 ítems.

---

### 4.3 Ausencia de timeouts, políticas de caché inconsistentes y falta de resiliencia en `fetch`
- **Severidad:** Media
- **Ubicación:** `lib/api/ordenes.ts`, `lib/api/productos.ts`, `lib/api/moderacion.ts`, `lib/api/usuarios.ts`, `lib/api/dashboard.ts:110`
- **Evidencia concreta:** Solo `obtenerEstadoServicios()` define `AbortSignal.timeout(5000)`. El resto de `fetch` carece de `signal` con timeout. Además `dashboard.ts:110` (`resBuyer`), `productos.ts` y `ordenes.ts` omiten `cache: "no-store"`, a diferencia de `resSeller`/`resFeedback`/`moderacion.ts`.
- **Riesgo/Impacto real:** Un microservicio degradado puede colgar indefinidamente el renderizado SSR de Next.js. La omisión de `cache: "no-store"` puede mezclar comportamiento de caché según la configuración de Next.js.
- **Cómo corregirlo:** Centralizar un wrapper `fetchWithTimeout` con `AbortSignal.timeout(5000)` y `cache: "no-store"` explícito para datos administrativos dinámicos.

---

### 4.4 Cero pruebas automatizadas, sin observabilidad y falta de `error.tsx`
- **Severidad:** Alta (Mantenibilidad)
- **Ubicación:** Todo el proyecto (`package.json`, `app/`)
- **Evidencia concreta:**
  - `package.json` solo define `dev`, `build`, `start`, `lint`. No existe ningún test unitario, de integración ni E2E.
  - No existen archivos `error.tsx` en `app/` ni en `app/(dashboard)/` para manejar errores de renderizado de forma aislada.
  - No hay logging estructurado ni monitoreo de errores (solo `console.log`/`warn`/`error`).
- **Riesgo/Impacto real:** Cualquier cambio en `lib/api/*` o `proxy.ts` carece de red de seguridad; errores en producción tumban la ruta completa sin degradación controlada.
- **Cómo corregirlo:** Incorporar `vitest` para probar `proxy.ts`, validación de esquemas, lógica de `alertas.ts` y helpers de autorización; añadir `app/(dashboard)/error.tsx` y logging estructurado en servidor.

---

## 5. Plan de acción priorizado

### Fase 1: Quick Wins (Seguridad crítica y correcciones inmediatas — 1 a 2 días)
1. **Corregir el bypass en `proxy.ts`:** Reemplazar `!req.url.includes("/unauthorized")` por `req.nextUrl.pathname !== "/unauthorized"`, tipar `sessionClaims` sin `any` y eliminar el `clerkClient` sin usar. Verificar en Clerk Dashboard que el *Session Token* incluya `metadata`.
2. **Proteger todas las Server Actions:** Crear `requireAdmin()` (`server-only`) e invocarlo en cada mutación de `usuarios.ts`, `ordenes.ts`, `productos.ts`, `moderacion.ts`, `moderacion/[id]/page.tsx` y `obtenerEstadoServicios`. Quitar `"use server"` de las funciones de solo lectura usadas exclusivamente por Server Components y reemplazarlo por `import "server-only"`.
3. **Corregir bugs críticos en `lib/api/usuarios.ts`:** Invertir `if (!usarApiReal)` en `obtenerDetalleUsuario` (línea 137) y eliminar `extraerRol()` para leer el rol real de `publicMetadata.role`.
4. **Sanear `npm run lint` y limpieza básica:** Arreglar `SystemStatusWidget.tsx` (`useEffect` + `try/finally`), `w-50` en `ProductoAcciones.tsx`, comillas sin escapar en `moderacion`, imports sin usar, y elegir un único gestor de paquetes eliminando el lockfile sobrante.

### Fase 2: Estabilización de contratos e integración real (3 a 5 días)
5. **Crear un cliente HTTP unificado (`lib/api/http.ts`):**
   - Normalizar URLs base (eliminar el bug de doble `/api/` y barras finales).
   - Adjuntar `x-api-key` obligatoria en **todas** las llamadas a microservicios.
   - Aplicar `AbortSignal.timeout(5000)` y `cache: "no-store"`.
   - Validar respuestas con `zod` (resolviendo de raíz la ambigüedad objeto vs `[0]` en `API_CONTRACTS.md` y alineando `reembolsarOrden` con Buyer App o documentando `PAYMENTS_API`).
6. **Eliminar el fallback silencioso a mocks cuando `USE_REAL_API=true`:** Propagar errores reales hacia `app/(dashboard)/error.tsx` y validar variables de entorno al inicio con `zod`.
7. **Validar entradas y asegurar URLs:** Validar IDs, `page` (`>= 1`) y enums con `zod`; usar `URLSearchParams` y `encodeURIComponent` tanto en `fetch` como en enlaces de paginación; añadir `AlertDialog` en acciones destructivas (`OrdenAcciones`, `ProductoAcciones`) y feedback de error en cliente.

### Fase 3: Cambios estructurales, escalabilidad y observabilidad (1 a 2 semanas)
8. **Paginación y búsqueda reales en Usuarios + Debounce global:** Pasar `query`, `limit` y `offset` a `clerkClient.users.getUserList(...)` y aplicar debounce (300ms) en los 4 componentes de filtro.
9. **Rediseñar Alertas y Audit Log:** Trasladar el cálculo de anomalías a endpoints agregados o procesos batch (sin tope de 100 ítems) e implementar un registro de auditoría estructurado para toda acción administrativa.
10. **Suite de pruebas y cabeceras de seguridad:** Configurar cabeceras HTTP en `next.config.ts` (`remotePatterns` para `next/image` + headers anti-clickjacking) y añadir tests automatizados (`vitest`) cubriendo autorización, `proxy.ts`, validación de contratos y reglas de alertas.
