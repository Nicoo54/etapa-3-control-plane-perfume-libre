import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { registrarAuditLog } from "@/lib/audit/logger";
import { mockPerfumes } from "@/lib/mocks/perfumes";
import { isRealApiEnabled, validateRealApiEnv } from "@/lib/env";
import {
  type ActionResult,
  apiObjectSchema,
  fetchAdminJson,
  fetchAdminJsonOrNull,
} from "@/lib/api/http";
import {
  estadoEnvioFiltroSchema,
  estadoPagoFiltroSchema,
  idSchema,
  limitSchema,
  pageSchema,
  searchQuerySchema,
} from "@/lib/validation/schemas";

export interface OrdenResumen {
  id: string;
  compradorId: string;
  vendedorId: string;
  fecha: string;
  total: number;
  estadoPago: string;
  estadoEnvio: string;
}

export interface OrdenDetalle extends OrdenResumen {
  items: {
    productoId: string;
    nombre: string;
    cantidad: number;
    precio: number;
    imagenUrl: string;
  }[];
  envioInfo?: {
    trackingId: string;
    operador: string;
    direccion: string;
    demoraDias: number;
  };
}

export interface FiltrosOrdenesParams {
  page?: number;
  limit?: number;
  q?: string;
  estadoPago?: string;
  estadoEnvio?: string;
}

export interface RespuestaOrdenesPaginadas {
  ordenes: OrdenResumen[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

const ordenResumenSchema = z.object({
  id: z.string(),
  compradorId: z.string(),
  vendedorId: z.string(),
  fecha: z.string(),
  total: z.number(),
  estadoPago: z.string(),
  estadoEnvio: z.string(),
});

const ordenesPaginadasSchema = apiObjectSchema(
  z.object({
    ordenes: z.array(ordenResumenSchema),
    totalCount: z.number(),
    totalPages: z.number(),
    currentPage: z.number(),
  }),
);

const ordenDetalleSchema = apiObjectSchema(
  ordenResumenSchema.extend({
    items: z.array(
      z.object({
        productoId: z.string(),
        nombre: z.string(),
        cantidad: z.number(),
        precio: z.number(),
        imagenUrl: z.string(),
      }),
    ),
    envioInfo: z
      .object({
        trackingId: z.string(),
        operador: z.string(),
        direccion: z.string(),
        demoraDias: z.number(),
      })
      .optional(),
  }),
);

const ordenMutationResponseSchema = apiObjectSchema(
  z.object({
    status: z.string().optional(),
    mensaje: z.string().optional(),
  }),
);

export async function obtenerOrdenes(
  params: FiltrosOrdenesParams = {},
): Promise<RespuestaOrdenesPaginadas> {
  await requireAdmin();

  const page = pageSchema.parse(params.page);
  const limit = limitSchema.parse(params.limit);
  const q = searchQuerySchema.parse(params.q);
  const estadoPago = estadoPagoFiltroSchema.parse(params.estadoPago);
  const estadoEnvio = estadoEnvioFiltroSchema.parse(params.estadoEnvio);

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return fetchAdminJson("buyer", "/api/admin/ordenes", {
      query: {
        page,
        limit,
        q: q || undefined,
        estadoPago: estadoPago !== "todos" ? estadoPago : undefined,
        estadoEnvio: estadoEnvio !== "todos" ? estadoEnvio : undefined,
      },
      schema: ordenesPaginadasSchema,
    });
  }

  return obtenerOrdenesMock({ page, limit, q, estadoPago, estadoEnvio });
}

export async function obtenerDetalleOrden(
  id: string,
): Promise<OrdenDetalle | null> {
  await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return null;

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return fetchAdminJsonOrNull(
      "buyer",
      `/api/admin/ordenes/${encodeURIComponent(parsedId.data)}`,
      { schema: ordenDetalleSchema },
    );
  }

  return obtenerDetalleOrdenMock(parsedId.data);
}

const ORDER_AUDIT_ACTION = {
  cancelar: "ORDER_CANCEL",
  activar: "ORDER_ACTIVATE",
  reembolsar: "ORDER_REFUND",
} as const;

async function ejecutarAccionOrden(
  id: string,
  accion: "cancelar" | "activar" | "reembolsar",
): Promise<ActionResult> {
  const { userId: actorUserId } = await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Identificador de orden inválido." };
  }

  const auditAction = ORDER_AUDIT_ACTION[accion];

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    try {
      await fetchAdminJson(
        "buyer",
        `/api/admin/ordenes/${encodeURIComponent(parsedId.data)}/${accion}`,
        {
          method: "POST",
          schema: ordenMutationResponseSchema,
        },
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : `No se pudo ${accion} la orden.`;
      await registrarAuditLog({
        actorUserId,
        action: auditAction,
        targetType: "ORDER",
        targetId: parsedId.data,
        status: "FAILED",
        errorMsg: message,
      });
      return { ok: false, error: message };
    }
  }

  await registrarAuditLog({
    actorUserId,
    action: auditAction,
    targetType: "ORDER",
    targetId: parsedId.data,
    status: "SUCCESS",
  });

  revalidatePath(`/ordenes/${parsedId.data}`);
  revalidatePath("/ordenes");
  revalidatePath("/auditoria");
  return { ok: true };
}

export async function cancelarOrden(id: string): Promise<ActionResult> {
  return ejecutarAccionOrden(id, "cancelar");
}

export async function reembolsarOrden(id: string): Promise<ActionResult> {
  return ejecutarAccionOrden(id, "reembolsar");
}

export async function activarOrden(id: string): Promise<ActionResult> {
  return ejecutarAccionOrden(id, "activar");
}

const MOCK_ORDENES: OrdenResumen[] = [
  {
    id: "ord_101",
    compradorId: "user_2X9aB1",
    vendedorId: "user_3Y8cC2",
    fecha: "2026-03-01T10:00:00Z",
    total: 4500000,
    estadoPago: "PAGADO",
    estadoEnvio: "ENTREGADO",
  },
  {
    id: "ord_102",
    compradorId: "user_5W6eE4",
    vendedorId: "user_3Y8cC2",
    fecha: "2026-03-05T14:30:00Z",
    total: 8200000,
    estadoPago: "PENDIENTE",
    estadoEnvio: "PENDIENTE",
  },
  {
    id: "ord_103",
    compradorId: "user_2X9aB1",
    vendedorId: "user_4Z7dD3",
    fecha: "2026-04-08T11:20:00Z",
    total: 12000000,
    estadoPago: "PAGADO",
    estadoEnvio: "EN_TRANSITO",
  },
  {
    id: "ord_104",
    compradorId: "user_5W6eE4",
    vendedorId: "user_4Z7dD3",
    fecha: "2026-03-09T09:15:00Z",
    total: 3500000,
    estadoPago: "PENDIENTE",
    estadoEnvio: "CANCELADO",
  },
  {
    id: "ord_105",
    compradorId: "user_2X9aB1",
    vendedorId: "user_3Y8cC2",
    fecha: "2026-04-10T16:45:00Z",
    total: 6400000,
    estadoPago: "PAGADO",
    estadoEnvio: "PREPARANDO",
  },
];

async function obtenerOrdenesMock(
  params: Required<FiltrosOrdenesParams>,
): Promise<RespuestaOrdenesPaginadas> {
  const { page, limit, q, estadoPago, estadoEnvio } = params;

  let filtradas = MOCK_ORDENES;
  const query = q.toLowerCase();
  if (query) {
    filtradas = filtradas.filter(
      (o) =>
        o.id.toLowerCase().includes(query) ||
        o.compradorId.toLowerCase().includes(query) ||
        o.vendedorId.toLowerCase().includes(query),
    );
  }

  if (estadoPago !== "todos") {
    filtradas = filtradas.filter((o) => o.estadoPago === estadoPago);
  }

  if (estadoEnvio !== "todos") {
    filtradas = filtradas.filter((o) => o.estadoEnvio === estadoEnvio);
  }

  const totalCount = filtradas.length;
  const totalPages = Math.ceil(totalCount / limit) || 1;
  const offset = (page - 1) * limit;
  const ordenesPaginadas = filtradas.slice(offset, offset + limit);

  return {
    ordenes: ordenesPaginadas,
    totalCount,
    totalPages,
    currentPage: page,
  };
}

async function obtenerDetalleOrdenMock(id: string): Promise<OrdenDetalle> {
  const perfumeBase = mockPerfumes[0];
  const ordenBase = MOCK_ORDENES.find((o) => o.id === id);

  return {
    id,
    compradorId: ordenBase?.compradorId ?? "user_2X9aB1",
    vendedorId: ordenBase?.vendedorId ?? "user_3Y8cC2",
    fecha: ordenBase?.fecha ?? new Date().toISOString(),
    total: ordenBase?.total ?? perfumeBase?.precio ?? 125000,
    estadoPago:
      ordenBase?.estadoPago ??
      (id === "ord_1002" || id === "ord_102" ? "PENDIENTE" : "PAGADO"),
    estadoEnvio:
      ordenBase?.estadoEnvio ??
      (id === "ord_1003" || id === "ord_101" ? "ENTREGADO" : "EN_TRANSITO"),
    items: [
      {
        productoId: perfumeBase?.id ?? "1",
        nombre: perfumeBase?.nombre ?? "Chanel No. 5 Eau de Parfum",
        cantidad: 1,
        precio: perfumeBase?.precio ?? 21000000,
        imagenUrl: perfumeBase?.imagenesUrl[0] ?? "",
      },
    ],
    envioInfo: {
      trackingId: `TRK-${id.replace("ord_", "")}`,
      operador: "Andreani",
      direccion: "Av. Alem 1253, Bahía Blanca",
      demoraDias: 4,
    },
  };
}
