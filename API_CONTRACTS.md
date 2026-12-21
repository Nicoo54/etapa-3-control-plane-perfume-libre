# Contratos de API - Control Plane

Este documento define los endpoints que el **Control Plane** necesita consumir de cada una de las aplicaciones individuales (Buyer, Seller, Shipping, Feedback) para funcionar correctamente.

> [!IMPORTANT]
> **Convención unificada de contratos:**
> - Todas las respuestas JSON exitosas deben retornar un **objeto JSON plano** (`{ ... }`), nunca un array envolvente de un elemento (`[ { ... } ]`).
> - Las variables `*_API_URL` representan el origen base del servicio (sin `/api` ni barra final); todas las rutas se resuelven como `${BASE_URL}/api/...`.
> - Los parámetros de filtro opcionales (`q`, `estado`, `motivo`, `estadoPago`, `estadoEnvio`) se omiten de la query string cuando no hay filtro activo.

---

## 1. Buyer App

### 1.1 Obtener metricas

**Método:** `GET`  
**Ruta:** `/api/admin/metricas`  
**Descripción:** Devuelve total de usuarios activos y las ordenes del dia

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "usuariosActivos": 1248,
  "ordenesHoy": 56
}
```

> [!NOTE]
> Un usuario activo se considera aquel con >1 compra histórica y al menos 1 transacción en los últimos 30 días.

### 1.2 Obtener estadísticas de un comprador

**Método:** `GET`  
**Ruta:** `/api/admin/usuarios/:id`  
**Descripción:** Devuelve la cantidad de compras totales y su cantidad de direcciones
**Headers Requeridos:**

- `x-api-key`: `[key]`

**Parámetros de Ruta (Path Params):**

- `id` _(string)_: El identificador único del usuario/comprador para filtrar los datos.

**Body Requerido (Request):**
_Ninguno._

**Escenario 1: El usuario es un vendedor (200 OK):**

```json
{
  "comprasTotales": 15,
  "direcciones": 3
}
```

**Escenario 2: El usuario no es un comprador (404 Not Found)**

> [!NOTE]
> Si el ID de Clerk proporcionado no existe en su tabla de usuarios, deben retornar un status 404. El Control Plane entenderá automáticamente que es un comprador normal y ocultará el panel de vendedor.

### 1.3 Obtener informacion de todas las ordenes de la app

**Método:** `GET`  
**Ruta:** `/api/admin/ordenes`  
**Descripción:** Devuelve una lista paginada con la información básica de las órdenes, permitiendo filtrar por búsqueda o estado.
**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Parámetros de Consulta (Query Params):**

- `page` _(opcional, string)_: Página actual a consultar. Por defecto 1.
- `limit` _(opcional, número)_: Límite de resultados por página. Por defecto 10.
- `q` _(opcional, string)_: Término de búsqueda (ID de orden, CompradorId o VendedorId).
- `estadoPago` _(opcional, string)_: Filtra por estado de pago (`PAGADO`, `PENDIENTE`).
- `estadoEnvio` _(opcional, string)_: Filtra por estado de orden/envío (`PENDIENTE`, `PAGADO`, `PREPARANDO`, `EN_TRANSITO`, `ENTREGADO`, `CANCELADO`).

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "ordenes": [
    {
      "id": "ord_1001",
      "compradorId": "user_2X9aB1",
      "vendedorId": "user_3Y8cC2",
      "fecha": "2026-06-25T13:22:15.123Z",
      "total": 125000,
      "estadoPago": "PAGADO",
      "estadoEnvio": "EN_TRANSITO"
    }
  ],
  "totalCount": 150,
  "totalPages": 15,
  "currentPage": 1
}
```

**Escenario 2: El usuario no es un comprador (404 Not Found)**

> [!NOTE]
> Si el ID de Clerk proporcionado no existe en su tabla de usuarios, deben retornar un status 404. El Control Plane entenderá automáticamente que es un comprador normal y ocultará el panel de vendedor.

### 1.4 Obtener informacion detallada de una orden de la app

**Método:** `GET`  
**Ruta:** `/api/admin/ordenes/:id`  
**Descripción:** Devuelve la información detallada de una orden específica, incluyendo los ítems comprados y la información de despacho
**Headers Requeridos:**

- `x-api-key`: `[key]`

**Parámetros de Ruta (Path Params):**

- `id` _(string)_: El identificador único del usuario/comprador para filtrar los datos.

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "id": "Ord_3AM3FA",
  "compradorId": "user_2X9aB1",
  "vendedorId": "user_3Y8cC2",
  "fecha": "2026-06-25T13:23:14.205Z",
  "total": 125000,
  "estadoPago": "PAGADO",
  "estadoEnvio": "ENTREGADO",
  "items": [
    {
      "productoId": "prod_1",
      "nombre": "Dior Sauvage 100ml",
      "cantidad": 1,
      "precio": 120000,
      "imagenUrl": "/images/dior-sauvage.jpg"
    },
    {
      "productoId": "prod_2",
      "nombre": "Paco Rabanne invictus 100ml",
      "cantidad": 1,
      "precio": 240000,
      "imagenUrl": "/images/paco-rabanne-invictus.jpg"
    }
  ],
  "envioInfo": {
    "trackingId": "TRK_3FAN2AF",
    "operador": "Andreani",
    "direccion": "Av. Alem 1253, Bahía Blanca",
    "demoraDias": 4
  }
}
```

**Escenario 2: Si la orden no existe (404 Not Found)**

> [!NOTE]
> Si el la orden no se encuentra, deben retornar un status 404. El Control Plane entenderá automáticamente que el id no existe o esta incorrecto.

### 1.5 Cancelar una orden

**Método:** `POST`  
**Ruta:** `/api/admin/ordenes/:idOrden/cancelar`  
**Descripción:** Cambia el estado de una orden a "Cancelado" La Buyer App debe encargarse de actualizar su base de datos. Opcionalmente, debería notificar a la Shipping App para detener el envío, pero por ahora solo cambia el estado en la base de datos de Buyer.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "status": "success",
  "mensaje": "La orden ord_1002 ha sido cancelada exitosamente"
}
```

**Escenario 2: Si la orden no existe (404 Not Found)**

> [!NOTE]
> Si el la orden no se encuentra, deben retornar un status 404. El Control Plane entenderá automáticamente que el id no existe o esta incorrecto.

### 1.6 Activar una orden

**Método:** `POST`  
**Ruta:** `/api/admin/ordenes/:idOrden/activar`  
**Descripción:** Cambia el estado de una orden a "Pagado" La Buyer App debe encargarse de actualizar su base de datos. Opcionalmente, debería notificar a la Shipping App para reactivar el envío, pero por ahora solo cambia el estado en la base de datos de Buyer.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "status": "success",
  "mensaje": "La orden ord_1002 ha sido reactivada"
}
```

**Escenario 2: Si la orden no existe (404 Not Found)**

> [!NOTE]
> Si el la orden no se encuentra, deben retornar un status 404. El Control Plane entenderá automáticamente que el id no existe o esta incorrecto.

### 1.7 Rembolsar una orden

**Método:** `POST`  
**Ruta:** `/api/admin/ordenes/:id/reembolsar`  
**Descripción:** Fuerza el reembolso de una orden.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Parámetros de Ruta (Path Params):**

- `id` _(string)_: El identificador único del usuario/comprador para filtrar los datos.

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "status": "success",
  "mensaje": "Orden reembolsada correctamente"
}
```

**Escenario 2: Si la orden ya estaba reembolsada o no puede ser procesada (400 Bad Request)**

**Escenario 3: Si la orden no existe (404 Not Found)**

> [!NOTE]
> Si el la orden no se encuentra, deben retornar un status 404. El Control Plane entenderá automáticamente que el id no existe o esta incorrecto.

## 2. Seller App

### 2.1 Obtener metricas

**Método:** `GET`  
**Ruta:** `/api/admin/metricas`  
**Descripción:** Devuelve total de vendedores y productos activos

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "vendedoresTotales": 15,
  "productosActivos": 342
}
```

### 2.2 Obtener estadísticas de un Vendedor

**Método:** `GET`  
**Ruta:** `/api/admin/vendedores/:id`  
**Descripción:** Devuelve un resumen de la actividad de ventas de un usuario utilizando su `userId` de Clerk.
**Headers Requeridos:**

- `x-api-key`: `[key]`

**Parámetros de Ruta (Path Params):**

- `id` _(string)_: El identificador único del usuario/comprador para filtrar los datos.

**Body Requerido (Request):**
_Ninguno._

**Escenario 1: El usuario es un vendedor (200 OK):**

```json
{
  "productosActivos": 45,
  "ventasTotales": 128
}
```

**Escenario 2: El usuario no es un vendedor (404 Not Found)**

> [!NOTE]
> Si el ID de Clerk proporcionado no existe en su tabla de vendedores, deben retornar un status 404. El Control Plane entenderá automáticamente que es un comprador normal y ocultará el panel de vendedor.

### 2.3 Obtener productos

**Método:** `GET`  
**Ruta:** `/api/admin/productos`  
**Descripción:** Devuelve una lista paginada de productos para el catálogo global

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Parámetros de Consulta (Query Params):**

- `page` _(opcional, string)_: Página actual a consultar. Por defecto 1.
- `limit` _(opcional, número)_: Límite de resultados por página. Por defecto 10.
- `q` _(opcional, string)_: Búsqueda por título, ID de producto o Vendedor.
- `estado` _(opcional, string)_: "activo", "pausado", "borrado" o "todos".

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "productos": [
    {
      "id": "1",
      "titulo": "Dior Sauvage",
      "precio": 210000,
      "stock": 50,
      "estado": "activo",
      "vendedorId": "seller_1",
      "vendedorNombre": "Aromas VIP",
      "imagenUrl": "https://example.com/dior-sauvage.jpg"
    }
  ],
  "totalCount": 150,
  "totalPages": 15,
  "currentPage": 1
}
```

### 2.4 Obtener detalle de un producto

**Método:** `GET`  
**Ruta:** `/api/admin/productos/:idProducto`  
**Descripción:** Devuelve la información detallada de un producto específico.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "id": "1",
  "titulo": "Dior Sauvage",
  "marca": "Dior",
  "precio": 210000,
  "stock": 50,
  "estado": "activo",
  "vendedorId": "seller_1",
  "vendedorNombre": "Aromas VIP",
  "imagenUrl": "https://example.com/dior-sauvage.jpg"
}
```

**Escenario 2: Si el producto no existe (404 Not Found)**

> [!NOTE]
> Si el producto no se encuentra, deben retornar un status 404.

### 2.5 Actualizar estado de un producto

**Método:** `PATCH`  
**Ruta:** `/api/admin/productos/:idProducto`  
**Descripción:** Modifica parcialmente los datos de un producto. Principalmente utilizado por el panel de control para cambiar la visibilidad (activar/pausar) de una publicación en el marketplace.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**

```json
{
  "estado": "estado"
}
```

> [!NOTE]
> Los estados validos son, "activo" y "pausado".

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "status": "success",
  "mensaje": "prod_412 se actualizó a activo"
}
```

**Escenario 2: Si se envía un estado inválido (400 Bad Request)**

> [!NOTE]
> Si el body contiene un estado que no es reconocido, retornar 400.

**Escenario 3: Si el producto no existe (404 Not Found)**

> [!NOTE]
> Si el producto no se encuentra, deben retornar un status 404.

### 2.6 Eliminar un producto

**Método:** `DELETE`  
**Ruta:** `/api/admin/productos/:idProducto`  
**Descripción:** Hace un soft delete sobre un producto del catálogo de la Seller App.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "status": "success",
  "mensaje": "prod_412 borrado exitosamente"
}
```

**Escenario 2: Si el producto no existe (404 Not Found)**

> [!NOTE]
> Si el producto no se encuentra, deben retornar un status 404.

## 3. Shipping App

### 3.1 Obtener metricas

**Método:** `GET`  
**Ruta:** `/api/admin/metricas`  
**Descripción:** Devuelve envios activos y entregados hoy

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "enviosActivos": 89,
  "entregadosHoy": 14
}
```

## 4. Feedback App

### 4.1 Obtener metricas

**Método:** `GET`  
**Ruta:** `/api/admin/metricas`  
**Descripción:** Devuelve promedio global y reportes pendientes (o cant total de reportes definir)

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "calificacionGlobal": 4.6,
  "reportesPendientes": 3
}
```

### 4.2 Obtener estadísticas de un vendedor

**Método:** `GET`  
**Ruta:** `/api/admin/vendedores/:id/metricas`  
**Descripción:** Calificacion del vendedor y cant de reportes recibidos
**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Escenario 1: El usuario es un vendedor (200 OK):**

```json
{
  "calificacion": 4.8,
  "reportesRecibidos": 5
}
```

**Escenario 2: El usuario no es un vendedor (404 Not Found)**

> [!NOTE]
> Si el ID de Clerk proporcionado no existe en su tabla de usuarios, deben retornar un status 404. El Control Plane entenderá automáticamente que es un comprador normal y ocultará el panel de vendedor.

### 4.3 Obtener Reportes Pendientes

**Método:** `GET`  
**Ruta:** `/api/admin/reportes`  
**Descripción:** Devuelve una lista paginada con los reportes que aun no han sido procesados, permitiendo filtrar por búsqueda o estado.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Parámetros de Consulta (Query Params):**

- `page` _(opcional, string)_: Página actual a consultar. Por defecto 1.
- `limit` _(opcional, número)_: Límite de resultados por página. Por defecto 10.
- `q` _(opcional, string)_: Término de búsqueda (ID de orden, CompradorId o VendedorId).
- `motivo` _(opcional, string)_: Filtra por el motivo del reporte. Por defecto todos _(Ej: `INAPROPIADO`, `FALSO_NO_APLICA`, `SPAM`, `LENGUAJE_OFENSIVO`)._ Por defecto `todos`.

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "reportes": [
    {
      "idReporte": "rep_101",
      "idResena": "res_abc",
      "motivo": "INAPROPIADO",
      "resenaComentario": "El vendedor me insultó por chat privado antes de enviar esto.",
      "calificacion": 1,
      "usuarioReportadoId": "user_3Y8cC2",
      "compradorReportanteId": "user_2X9aB1",
      "fechaReporte": "2026-06-24T10:00:00Z"
    }
  ],
  "totalCount": 12,
  "totalPages": 2,
  "currentPage": 1
}
```

### 4.4 Obtener detalles de un reporte especifico

**Método:** `GET`  
**Ruta:** `/api/admin/reportes/:id`  
**Descripción:** Obtiene la información ampliada de un reporte específico para la vista de moderación.
**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**
_Ninguno._

**Parámetros de Ruta (Path Params):**

- `id` _(string)_: El identificador único del reporte para filtrar los datos.

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "idReporte": "rep_101",
  "idResena": "res_abc",
  "motivo": "INAPROPIADO",
  "resenaComentario": "El vendedor me insultó por chat privado antes de enviar esto.",
  "calificacion": 1,
  "usuarioReportadoId": "user_3Y8cC2",
  "usuarioReportadoNombre": "Aromas VIP",
  "compradorReportanteId": "user_2X9aB1",
  "fechaReporte": "2026-06-24T10:00:00Z",
  "estado": "pendiente"
}
```

### 4.5 Ejecutar Decisión de Moderación

**Método:** `PATCH`  
**Ruta:** `/api/admin/reportes/:idReporte`  
**Descripción:** Aplica la decisión tomada por el administrador. La Feedback App debe encargarse de cambiar el EstadoResena o de crear el registro de ModeracionResena correspondiente.

**Headers Requeridos:**

- `x-api-key`: `[key]`

**Body Requerido (Request):**

```json
{
  "decision": "OCULTAR"
}
```

> [!NOTE]
> (Valores permitidos para decision: "RECHAZAR", "OCULTAR", "ELIMINAR") _(Eliminar corresponde a un soft delete)_

_Ejemplo de JSON enviado (`application/json`):_

```json
{
  "decision": "OCULTAR"
}
```

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "status": "success",
  "mensaje": "El reporte rep_101 ha sido procesado exitosamente"
}
```

**Escenario 2: Si el reporte no existe (404 Not Found)**

> [!NOTE]
> Si el reporte no se encuentra, deben retornar un status 404. El Control Plane entenderá automáticamente que el id no existe o esta incorrecto.

### 4.6 Obtener estadísticas de un comprador

**Método:** `GET`  
**Ruta:** `/api/admin/compradores/:id/metricas`  
**Descripción:** Retorna el comportamiento del comprador dentro del ecosistema de reseñas y reportes.
**Headers Requeridos:**

- `x-api-key`: `[key]`

**Parámetros de Ruta (Path Params):**

- `id` _(string)_: El identificador único del usuario/comprador para filtrar los datos.

**Body Requerido (Request):**
_Ninguno._

**Escenario 1: El usuario es un comprador (200 OK):**

```json
{
  "calificacionesEnviadas": 20,
  "reportesEnviados": 5,
  "calificacionPromedioDada": 4.8
}
```

**Escenario 2: El usuario no es un comprador (404 Not Found)**

> [!NOTE]
> Si el ID de Clerk proporcionado no existe en su tabla de usuarios, deben retornar un status 404.

## 5. Todas las apps

### 5.1 Health Check

**Método:** `GET`  
**Ruta:** `/api/health`  
**Descripción:** Verifica que el microservicio esté en línea. Usado para medir la latencia de la plataforma. No requiere autenticación.
**Headers Requeridos:**
_Ninguno._

**Body Requerido (Request):**
_Ninguno._

**Ejemplo de respuesta Exitosa (200 OK):**

```json
{
  "status": "operativo",
  "timestamp": "2026-06-25T13:22:15.123Z",
  "service": "nombre-de-la-app"
}
```

> [!NOTE]
> Para el equipo de desarrollo: El Control Plane evalúa la salud del servicio basándose principalmente en el código de estado HTTP (200 OK) y en el tiempo de respuesta (latencia). El JSON devuelto es puramente informativo. En esta instancia no se utiliza, pero lo más importante para que el dashboard marque el servicio como "operativo" es que este endpoint responda lo más rápido posible.
