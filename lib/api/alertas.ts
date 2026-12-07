import "server-only";

import { requireAdmin } from "@/lib/auth/require-admin";
import { centavosAPesos, formatearDinero } from "@/lib/utils";
import { obtenerOrdenes } from "./ordenes";
import { obtenerProductos } from "./productos";
import { obtenerReportesPendientes } from "./moderacion";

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

export async function obtenerAlertasActivas(): Promise<Alerta[]> {
  await requireAdmin();
  const alertas: Alerta[] = [];
  const ahora = new Date();

  const [ordenesData, catalogoData, reportesData] = await Promise.all([
    obtenerOrdenes({ limit: 100 }),
    obtenerProductos({ limit: 100 }),
    obtenerReportesPendientes({ limit: 100 }),
  ]);

  // ============================================================================
  // 1. ALERTA DE LOGÍSTICA: Órdenes demoradas (Más de 5 días en tránsito)
  // ============================================================================
  const ordenesEnTransito = ordenesData.ordenes.filter(
    (o) =>
      (o.estadoEnvio === "En Tránsito" || o.estadoEnvio === "Pendiente") &&
      o.estadoPago === "Pagado",
  );

  ordenesEnTransito.forEach((orden) => {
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
  });

  // ============================================================================
  // 2. ALERTA DE PRECIO: Posible estafa o error de tipeo (Menos de $10.000)
  // ============================================================================
  const productosSospechosos = catalogoData.productos.filter(
    (p) => centavosAPesos(p.precio) < 10000 && p.estado === "activo",
  );

  productosSospechosos.forEach((prod) => {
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
  });

  // ============================================================================
  // 3. ALERTA DE MODERACIÓN: Vendedores con comportamiento tóxico o estafas
  // ============================================================================
  const reportesPorVendedor: Record<string, number> = {};

  reportesData.reportes.forEach((reporte) => {
    if (
      reporte.motivo === "LENGUAJE_OFENSIVO" ||
      reporte.motivo === "INAPROPIADO" ||
      reporte.motivo === "FALSO_NO_APLICA"
    ) {
      reportesPorVendedor[reporte.usuarioReportadoId] =
        (reportesPorVendedor[reporte.usuarioReportadoId] || 0) + 1;
    }
  });

  Object.entries(reportesPorVendedor).forEach(([usuarioId, cantidad]) => {
    if (cantidad >= 2) {
      const reporteReferencia = reportesData.reportes.find(
        (r) => r.usuarioReportadoId === usuarioId,
      );
      const nombreRef = reporteReferencia?.usuarioReportadoNombre || usuarioId;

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
  });

  return alertas;
}
