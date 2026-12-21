import "server-only";

import { requireAdmin } from "@/lib/auth/require-admin";
import { centavosAPesos, formatearDinero } from "@/lib/utils";
import { obtenerOrdenes, type OrdenResumen } from "./ordenes";
import { obtenerProductos, type ProductoResumen } from "./productos";
import { obtenerReportesPendientes, type Reporte } from "./moderacion";

export interface Alerta {
  id: string;
  tipo: "LOGISTICA" | "PRECIO" | "MODERACION" | "SEGURIDAD";
  severidad: "ALTA" | "MEDIA" | "BAJA";
  titulo: string;
  descripcion: string;
  fechaDeteccion: string;
  entidadId: string;
  accionUrl: string;
}

const BATCH_LIMIT = 100;
const MAX_SCAN_PAGES = 20;

async function collectAllPages<TItem, TPage extends { totalPages: number }>(
  fetchPage: (page: number) => Promise<TPage>,
  extractItems: (pageData: TPage) => TItem[],
): Promise<TItem[]> {
  const firstPage = await fetchPage(1);
  const allItems = [...extractItems(firstPage)];
  const totalPages = Math.min(firstPage.totalPages, MAX_SCAN_PAGES);

  if (totalPages > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2)),
    );
    for (const pageData of remainingPages) {
      allItems.push(...extractItems(pageData));
    }
  }

  return allItems;
}

export async function obtenerAlertasActivas(): Promise<Alerta[]> {
  await requireAdmin();
  const alertas: Alerta[] = [];
  const ahora = new Date();

  const [ordenes, productos, reportes] = await Promise.all([
    collectAllPages<OrdenResumen, Awaited<ReturnType<typeof obtenerOrdenes>>>(
      (page) => obtenerOrdenes({ page, limit: BATCH_LIMIT }),
      (res) => res.ordenes,
    ),
    collectAllPages<
      ProductoResumen,
      Awaited<ReturnType<typeof obtenerProductos>>
    >(
      (page) => obtenerProductos({ page, limit: BATCH_LIMIT }),
      (res) => res.productos,
    ),
    collectAllPages<
      Reporte,
      Awaited<ReturnType<typeof obtenerReportesPendientes>>
    >(
      (page) => obtenerReportesPendientes({ page, limit: BATCH_LIMIT }),
      (res) => res.reportes,
    ),
  ]);

  // 1. ALERTA DE LOGÍSTICA: Órdenes demoradas (Más de 5 días pagadas sin entregar ni cancelar)
  for (const orden of ordenes) {
    if (
      orden.estadoPago === "PAGADO" &&
      orden.estadoEnvio !== "ENTREGADO" &&
      orden.estadoEnvio !== "CANCELADO"
    ) {
      const fechaOrden = new Date(orden.fecha);
      const diasTranscurridos = Math.floor(
        (ahora.getTime() - fechaOrden.getTime()) / (1000 * 60 * 60 * 24),
      );

      if (diasTranscurridos > 5) {
        alertas.push({
          id: `alrt_log_${orden.id}`,
          tipo: "LOGISTICA",
          severidad: "MEDIA",
          titulo: "Posible pérdida de paquete",
          descripcion: `La orden ${orden.id} lleva ${diasTranscurridos} días desde su creación y continúa en tránsito.`,
          fechaDeteccion: ahora.toISOString(),
          entidadId: orden.id,
          accionUrl: `/ordenes/${orden.id}`,
        });
      }
    }
  }

  // 2. ALERTA DE PRECIO: Posible estafa o error de tipeo (Menos de $10.000)
  for (const prod of productos) {
    if (centavosAPesos(prod.precio) < 10000 && prod.estado === "activo") {
      alertas.push({
        id: `alrt_prc_${prod.id}`,
        tipo: "PRECIO",
        severidad: "ALTA",
        titulo: "Precio irrisorio detectado",
        descripcion: `El vendedor ${prod.vendedorNombre} publicó "${prod.titulo}" a un valor anormalmente bajo (${formatearDinero(prod.precio)}).`,
        fechaDeteccion: ahora.toISOString(),
        entidadId: prod.id,
        accionUrl: `/productos/${prod.id}`,
      });
    }
  }

  // 3. ALERTA DE MODERACIÓN: Vendedores con comportamiento tóxico o estafas (O(N))
  const reportesPorVendedor = new Map<
    string,
    { cantidad: number; nombreRef: string }
  >();

  for (const reporte of reportes) {
    if (
      reporte.motivo === "LENGUAJE_OFENSIVO" ||
      reporte.motivo === "INAPROPIADO" ||
      reporte.motivo === "FALSO_NO_APLICA"
    ) {
      const existing = reportesPorVendedor.get(reporte.usuarioReportadoId);
      if (existing) {
        existing.cantidad += 1;
      } else {
        reportesPorVendedor.set(reporte.usuarioReportadoId, {
          cantidad: 1,
          nombreRef:
            reporte.usuarioReportadoNombre || reporte.usuarioReportadoId,
        });
      }
    }
  }

  for (const [usuarioId, { cantidad, nombreRef }] of reportesPorVendedor) {
    if (cantidad >= 2) {
      alertas.push({
        id: `alrt_mod_${usuarioId}`,
        tipo: "MODERACION",
        severidad: "ALTA",
        titulo: "Pico de reportes graves",
        descripcion: `El usuario ${nombreRef} tiene ${cantidad} reportes pendientes por comportamiento tóxico o fraude.`,
        fechaDeteccion: ahora.toISOString(),
        entidadId: usuarioId,
        accionUrl: `/usuarios/${usuarioId}`,
      });
    }
  }

  return alertas;
}
