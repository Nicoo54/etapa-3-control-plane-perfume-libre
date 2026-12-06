# 🧭 Roadmap: Control Plane (Panel de Administración)

- [✓] **UI:** Mejorar healt check pagina principal.
- [✓] **UI:** Mejorar pagina principal (ver q se puede agregar).
- [✓] **Profundizar:** Agregar navegación en las tarjetas. (Ej: vendedor tiene 120 productos tocas ahi y te manda a ellos)
- [✓] **Detalle:** Implementar skeletons o loading pages.
- [✓] **Detalle:** Implementar not found page.

- [] **Detalle:** mejorar codigo general
- [] **Calidad:** Usar estados reales (pagos, envios, ordenes de la buyer app)
- [] **Profundizar:** Mejorar mocks haciendo que tengan sentido (mismos ids, sentido (un vendedor siempre es un vendedor), etc)
- [] **Profundizar:** Cambiar imagenes y productos por los mocks de la buyer app
- [] **Detalle:** mejorar UI en celular (sobretodo el sidebar)
- [] **Detalle:** Agregar algo de envios?
- [] **Detalle:** Implementar todas las apis q falta (en lib->api)

## 📌 1. Módulo de Usuarios (Gestión de Identidades)

- [✓] **UI:** Migrar a Data Table (shadcn) con buscador por email/nombre.
- [✓] **Acción:** Suspender / Activar cuenta (Banear).
- [✓] **Acción:** Edición de Rol (Promover a `admin` o degradar a `user`).
- [✓] **Detalle:** Ver información rápida del usuario (fecha de registro, estado).
- [✓] **Detalle:** Enriquecer datos de detalle.

## 📦 2. Módulo de Catálogo (Moderación de Productos)

- [✓] **UI:** Listado completo de todos los perfumes en la plataforma (Data Table).
- [✓] **Acción:** Pausar publicación (Ocultarla temporalmente del frontend de Buyer).
- [✓] **Acción:** Reanudar publicación.
- [✓] **Acción:** Eliminar publicación (Hard delete o Soft delete).
- [✓] **Detalle:** Ver foto, marca, precio y vendedor que lo publicó.

## 🛒 3. Módulo de Órdenes (Resolución de Conflictos)

- [✓] **UI:** Listado global de órdenes (Data Table) con filtros por estado.
- [✓] **Acción:** Forzar cancelación de orden (si el vendedor no responde).
- [✓] **Acción:** Marcar para reembolso (conectar con mock de Payments).
- [✓] **Detalle:** Ver items comprados, estado del envío y montos totales.

## ⚖️ 4. Módulo de Moderación (Feedback & Reportes)

- [✓] **UI:** Listado de reseñas reportadas o con baja calificación.
- [✓] **Acción:** Ocultar/Eliminar comentario ofensivo.
- [✓] **Acción:** Ignorar/Desestimar reporte (marcar como "Revisado").
- [✓] **Detalle:** Ver el comentario original y quién lo reportó.

## 🚨 5. Alertas Inteligentes (Monitoreo de Anomalías)

_Centro de notificaciones automáticas para que el Admin actúe rápido._

- [✓] **Alerta de Logística:** Órdenes con más de X días en estado "Enviado" sin entregar.
- [✓] **Alerta de Precios:** Perfumes publicados con precios sospechosamente bajos o altos (posible fraude o error de tipeo).
- [✓] **Alerta de Vendedores:** Vendedor con múltiples reportes o reseñas de 1 estrella recientes.
- [✓] **Alerta de Compradores:** Usuarios con actividad inusual (ej: 15 reseñas dejadas en 1 hora = posible bot/troll).

### 📋 Tareas Pendientes (TODOs)

- [✓] Integrar clerk y crear usuario
- [✓] Configurar el middleware de autenticación para validar la cabecera `api-key`.
- [✓] Se podria mejorar las opciones por ej mostrando las ordenes de cada usuario, todos los envios con sus detalles, etc. (No se bien q guarda cada app asiq lo hicel lo mas simple posible)
