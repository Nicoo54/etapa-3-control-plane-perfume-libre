import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";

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
  params: { page?: number; limit?: number; q?: string; motivo?: string } = {},
): Promise<RespuestaReportes> {
  await requireAdmin();
  const { page = 1, limit = 8, q = "", motivo = "todos" } = params;
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.FEEDBACK_API_URL}/api/admin/reportes?page=${page}&limit=${limit}&q=${q}&motivo=${motivo}&estado=pendiente`,
        {
          headers: {
            "x-api-key": process.env.FEEDBACK_API_KEY || "",
          },
          cache: "no-store",
        },
      );
      if (res.ok) {
        return await res.json();
      }
    } catch (error) {
      console.warn("Fallo API real de Moderación, usando mocks:", error);
    }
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
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.FEEDBACK_API_URL}/api/admin/reportes/${id}`,
        {
          headers: {
            "x-api-key": process.env.FEEDBACK_API_KEY || "",
          },
          cache: "no-store",
        },
      );
      if (res.ok) {
        return await res.json();
      }
    } catch (error) {
      console.warn("Fallo API real de detalle reporte, usando mock:", error);
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockReportes.find((r) => r.idReporte === id) || null;
}

export async function ejecutarModeracion(
  idReporte: string,
  decision: "RECHAZAR" | "OCULTAR" | "ELIMINAR",
) {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      await fetch(
        `${process.env.FEEDBACK_API_URL}/api/admin/reportes/${idReporte}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": process.env.FEEDBACK_API_KEY || "",
          },
          body: JSON.stringify({ decision }),
        },
      );
    } catch (error) {
      console.error("Error al enviar decisión de moderación:", error);
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const repIndex = mockReportes.findIndex((r) => r.idReporte === idReporte);
    if (repIndex > -1) {
      mockReportes[repIndex].estado = "resuelto";
    }
  }

  revalidatePath("/moderacion");
  redirect("/moderacion");
}
