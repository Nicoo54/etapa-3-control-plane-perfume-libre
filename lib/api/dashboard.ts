import "server-only";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { isRealApiEnabled, validateRealApiEnv } from "@/lib/env";
import {
  apiObjectSchema,
  fetchAdminJson,
  pingServiceHealth,
} from "@/lib/api/http";
import type { MetricasDashboard, ServicioStatus } from "@/lib/types/dashboard";

export type { MetricasDashboard, ServicioStatus };

const buyerMetricasSchema = apiObjectSchema(
  z.object({
    usuariosActivos: z.number(),
    ordenesHoy: z.number(),
  }),
);

const sellerMetricasSchema = apiObjectSchema(
  z.object({
    vendedoresTotales: z.number().optional(),
    productosActivos: z.number(),
  }),
);

const feedbackMetricasSchema = apiObjectSchema(
  z.object({
    calificacionGlobal: z.number().optional(),
    reportesPendientes: z.number(),
  }),
);

/*
    Función para obtener el estado de los servicios.
    Si tarda mas de 5 segundos en responder, se considera "caido".
    Si tarda entre 3 y 5 segundos, se considera "degradado".
    Si responde en menos de 3 segundos, se considera "operativo".
*/
export async function obtenerEstadoServicios(): Promise<ServicioStatus[]> {
  await requireAdmin();

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return Promise.all([
      pingServiceHealth("buyer", "Buyer App"),
      pingServiceHealth("seller", "Seller App"),
      pingServiceHealth("shipping", "Shipping API"),
      pingServiceHealth("feedback", "Feedback App"),
    ]);
  }

  await new Promise((resolve) => setTimeout(resolve, 400));

  return [
    {
      nombre: "Buyer App",
      estado: "operativo",
      ping: "32ms",
    },
    {
      nombre: "Seller App",
      estado: "operativo",
      ping: "45ms",
    },
    {
      nombre: "Shipping API",
      estado: "operativo",
      ping: "120ms",
    },
    {
      nombre: "Feedback App",
      estado: "operativo",
      ping: "38ms",
    },
  ];
}

export async function obtenerMetricasGlobales(): Promise<MetricasDashboard> {
  await requireAdmin();

  if (isRealApiEnabled()) {
    validateRealApiEnv();

    const [dataBuyer, dataSeller, dataFeedback] = await Promise.all([
      fetchAdminJson("buyer", "/api/admin/metricas", {
        schema: buyerMetricasSchema,
      }),
      fetchAdminJson("seller", "/api/admin/metricas", {
        schema: sellerMetricasSchema,
      }),
      fetchAdminJson("feedback", "/api/admin/metricas", {
        schema: feedbackMetricasSchema,
      }),
    ]);

    return {
      usuariosActivos: dataBuyer.usuariosActivos.toLocaleString("es-AR"),
      ordenesHoy: dataBuyer.ordenesHoy.toString(),
      productosCatalogo: dataSeller.productosActivos.toLocaleString("es-AR"),
      reportesPendientes: dataFeedback.reportesPendientes.toString(),
    };
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  return {
    usuariosActivos: "1.248",
    productosCatalogo: "342",
    ordenesHoy: "56",
    reportesPendientes: "3",
  };
}
