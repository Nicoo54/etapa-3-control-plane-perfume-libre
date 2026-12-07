import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { registrarAuditLog } from "@/lib/audit/logger";
import { isRealApiEnabled, validateRealApiEnv } from "@/lib/env";
import {
  type ActionResult,
  apiObjectSchema,
  fetchAdminJson,
  fetchAdminJsonOrNull,
} from "@/lib/api/http";
import {
  decisionModeracionSchema,
  idSchema,
  limitSchema,
  motivoReporteFiltroSchema,
  pageSchema,
  searchQuerySchema,
} from "@/lib/validation/schemas";

export interface Reporte {
  idReporte: string;
  idResena: string;
  motivo: "INAPROPIADO" | "FALSO_NO_APLICA" | "SPAM" | "LENGUAJE_OFENSIVO";
  resenaComentario: string;
  calificacion: number;
  usuarioReportadoId: string;
  usuarioReportadoNombre?: string;
  compradorReportanteId: string;
  fechaReporte: string;
  estado: "pendiente" | "resuelto";
}

export interface FiltrosReportesParams {
  page?: number;
  limit?: number;
  q?: string;
  motivo?: string;
}

export interface RespuestaReportes {
  reportes: Reporte[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

const reporteSchema = z.object({
  idReporte: z.string(),
  idResena: z.string(),
  motivo: z.enum([
    "INAPROPIADO",
    "FALSO_NO_APLICA",
    "SPAM",
    "LENGUAJE_OFENSIVO",
  ]),
  resenaComentario: z.string(),
  calificacion: z.number(),
  usuarioReportadoId: z.string(),
  usuarioReportadoNombre: z.string().optional(),
  compradorReportanteId: z.string(),
  fechaReporte: z.string(),
  estado: z.enum(["pendiente", "resuelto"]).optional().default("pendiente"),
});

const respuestaReportesSchema = apiObjectSchema(
  z.object({
    reportes: z.array(reporteSchema),
    totalCount: z.number(),
    totalPages: z.number(),
    currentPage: z.number(),
  }),
);

const reporteDetalleSchema = apiObjectSchema(reporteSchema);

const moderacionMutationSchema = apiObjectSchema(
  z.object({
    status: z.string().optional(),
    mensaje: z.string().optional(),
  }),
);

const mockReportes: Reporte[] = [
  {
    idReporte: "rep_101",
    idResena: "res_abc",
    motivo: "INAPROPIADO",
    resenaComentario:
      "El vendedor me insultó por chat privado antes de enviar esto.",
    calificacion: 1,
    usuarioReportadoId: "user_3Y8cC2",
    usuarioReportadoNombre: "Aromas VIP",
    compradorReportanteId: "user_2X9aB1",
    fechaReporte: "2026-06-24T10:00:00Z",
    estado: "pendiente",
  },
  {
    idReporte: "rep_102",
    idResena: "res_xyz",
    motivo: "FALSO_NO_APLICA",
    resenaComentario: "Nunca me llegó nada, estafa piramidal.",
    calificacion: 1,
    usuarioReportadoId: "user_4Z7dD3",
    usuarioReportadoNombre: "Perfumes Baratos",
    compradorReportanteId: "user_2X9aB1",
    fechaReporte: "2026-06-23T15:30:00Z",
    estado: "pendiente",
  },
  {
    idReporte: "rep_103",
    idResena: "res_123",
    motivo: "SPAM",
    resenaComentario:
      "Visiten mi tienda www.perfumesbaratos.com para mejores precios!!!",
    calificacion: 5,
    usuarioReportadoId: "user_5W6eE4",
    usuarioReportadoNombre: "Perfumes Baratos",
    compradorReportanteId: "user_2X9aB1",
    fechaReporte: "2026-06-25T09:15:00Z",
    estado: "pendiente",
  },
  {
    idReporte: "rep_104",
    idResena: "res_789",
    motivo: "LENGUAJE_OFENSIVO",
    resenaComentario:
      "Un desastre, el perfume es una m*erda y el vendedor un hdp.",
    calificacion: 1,
    usuarioReportadoId: "user_3Y8cC2",
    usuarioReportadoNombre: "Aromas VIP",
    compradorReportanteId: "user_2X9aB1",
    fechaReporte: "2026-06-25T11:45:00Z",
    estado: "pendiente",
  },
];

export async function obtenerReportesPendientes(
  params: FiltrosReportesParams = {},
): Promise<RespuestaReportes> {
  await requireAdmin();

  const page = pageSchema.parse(params.page);
  const limit = limitSchema.parse(params.limit);
  const q = searchQuerySchema.parse(params.q);
  const motivo = motivoReporteFiltroSchema.parse(params.motivo);

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return fetchAdminJson("feedback", "/api/admin/reportes", {
      query: {
        page,
        limit,
        q: q || undefined,
        motivo: motivo !== "todos" ? motivo : undefined,
      },
      schema: respuestaReportesSchema,
    });
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  let filtrados = mockReportes.filter((r) => r.estado === "pendiente");

  if (q) {
    const query = q.toLowerCase();
    filtrados = filtrados.filter(
      (r) =>
        r.resenaComentario.toLowerCase().includes(query) ||
        r.usuarioReportadoId.toLowerCase().includes(query) ||
        r.idReporte.toLowerCase().includes(query),
    );
  }

  if (motivo !== "todos") {
    filtrados = filtrados.filter((r) => r.motivo === motivo);
  }

  const totalCount = filtrados.length;
  const totalPages = Math.ceil(totalCount / limit) || 1;
  const offset = (page - 1) * limit;
  const paginados = filtrados.slice(offset, offset + limit);

  return { reportes: paginados, totalCount, totalPages, currentPage: page };
}

export async function obtenerDetalleReporte(
  id: string,
): Promise<Reporte | null> {
  await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return null;

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return fetchAdminJsonOrNull(
      "feedback",
      `/api/admin/reportes/${encodeURIComponent(parsedId.data)}`,
      { schema: reporteDetalleSchema },
    );
  }

  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockReportes.find((r) => r.idReporte === parsedId.data) || null;
}

export async function ejecutarModeracion(
  idReporte: string,
  decision: "RECHAZAR" | "OCULTAR" | "ELIMINAR",
): Promise<ActionResult> {
  const { userId: actorUserId } = await requireAdmin();

  const parsedId = idSchema.safeParse(idReporte);
  const parsedDecision = decisionModeracionSchema.safeParse(decision);
  if (!parsedId.success || !parsedDecision.success) {
    return { ok: false, error: "Parámetros de moderación inválidos." };
  }

  const auditAction = `MODERATION_${parsedDecision.data}`;

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    try {
      await fetchAdminJson(
        "feedback",
        `/api/admin/reportes/${encodeURIComponent(parsedId.data)}`,
        {
          method: "PATCH",
          body: { decision: parsedDecision.data },
          schema: moderacionMutationSchema,
        },
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo aplicar la decisión de moderación.";
      await registrarAuditLog({
        actorUserId,
        action: auditAction,
        targetType: "REPORT",
        targetId: parsedId.data,
        status: "FAILED",
        errorMsg: message,
        metadata: { decision: parsedDecision.data },
      });
      return { ok: false, error: message };
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const repIndex = mockReportes.findIndex(
      (r) => r.idReporte === parsedId.data,
    );
    if (repIndex > -1) {
      mockReportes[repIndex].estado = "resuelto";
    }
  }

  await registrarAuditLog({
    actorUserId,
    action: auditAction,
    targetType: "REPORT",
    targetId: parsedId.data,
    status: "SUCCESS",
    metadata: { decision: parsedDecision.data },
  });

  revalidatePath("/moderacion");
  revalidatePath(`/moderacion/${parsedId.data}`);
  revalidatePath("/auditoria");
  return { ok: true };
}
