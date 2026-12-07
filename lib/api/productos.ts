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
  estadoProductoActualSchema,
  estadoProductoFiltroSchema,
  idSchema,
  limitSchema,
  pageSchema,
  searchQuerySchema,
} from "@/lib/validation/schemas";

export interface ProductoResumen {
  id: string;
  titulo: string;
  marca: string;
  precio: number;
  stock: number;
  estado: "activo" | "pausado" | "borrado";
  vendedorId: string;
  vendedorNombre: string;
  imagenUrl: string;
  calificacionProducto?: number;
  calificacionVendedor?: number;
}

export interface FiltrosProductosParams {
  page?: number;
  limit?: number;
  q?: string;
  estado?: string;
}

export interface RespuestaProductosPaginados {
  productos: ProductoResumen[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

const productoResumenSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  marca: z.string().optional().default("Sin marca"),
  precio: z.number(),
  stock: z.number(),
  estado: z.enum(["activo", "pausado", "borrado"]),
  vendedorId: z.string(),
  vendedorNombre: z.string(),
  imagenUrl: z.string().optional().default(""),
  calificacionProducto: z.number().optional(),
  calificacionVendedor: z.number().optional(),
});

const productosPaginadosSchema = apiObjectSchema(
  z.object({
    productos: z.array(productoResumenSchema),
    totalCount: z.number(),
    totalPages: z.number(),
    currentPage: z.number(),
  }),
);

const productoDetalleSchema = apiObjectSchema(productoResumenSchema);

const productoMutationResponseSchema = apiObjectSchema(
  z.object({
    status: z.string().optional(),
    mensaje: z.string().optional(),
  }),
);

const mockProductos: ProductoResumen[] = mockPerfumes.map((perfume) => ({
  id: perfume.id,
  titulo: perfume.nombre,
  marca: perfume.marca,
  precio: perfume.precio,
  stock: 15,
  estado: "activo",
  vendedorId: "user_3Y8cC2",
  vendedorNombre: perfume.vendedor,
  imagenUrl: perfume.imagenesUrl[0] ?? "",
  calificacionProducto: perfume.calificacionProducto,
  calificacionVendedor: perfume.calificacionVendedor,
}));

export async function obtenerProductos(
  params: FiltrosProductosParams = {},
): Promise<RespuestaProductosPaginados> {
  await requireAdmin();

  const page = pageSchema.parse(params.page);
  const limit = limitSchema.parse(params.limit);
  const q = searchQuerySchema.parse(params.q);
  const estado = estadoProductoFiltroSchema.parse(params.estado);

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return fetchAdminJson("seller", "/api/admin/productos", {
      query: {
        page,
        limit,
        q: q || undefined,
        estado: estado !== "todos" ? estado : undefined,
      },
      schema: productosPaginadosSchema,
    });
  }

  await new Promise((resolve) => setTimeout(resolve, 300));
  let filtrados = [...mockProductos];

  if (q) {
    const query = q.toLowerCase();
    filtrados = filtrados.filter(
      (p) =>
        p.titulo.toLowerCase().includes(query) ||
        p.vendedorNombre.toLowerCase().includes(query) ||
        p.vendedorId.toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query),
    );
  }

  if (estado !== "todos") {
    filtrados = filtrados.filter((p) => p.estado === estado);
  }

  const totalCount = filtrados.length;
  const totalPages = Math.ceil(totalCount / limit) || 1;
  const offset = (page - 1) * limit;
  const productosPaginados = filtrados.slice(offset, offset + limit);

  return {
    productos: productosPaginados,
    totalCount,
    totalPages,
    currentPage: page,
  };
}

export async function obtenerDetalleProducto(
  id: string,
): Promise<ProductoResumen | null> {
  await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return null;

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return fetchAdminJsonOrNull(
      "seller",
      `/api/admin/productos/${encodeURIComponent(parsedId.data)}`,
      { schema: productoDetalleSchema },
    );
  }

  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockProductos.find((p) => p.id === parsedId.data) || null;
}

export async function toggleEstadoProducto(
  id: string,
  estadoActual: "activo" | "pausado" | "borrado",
): Promise<ActionResult> {
  const { userId: actorUserId } = await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  const parsedEstado = estadoProductoActualSchema.safeParse(estadoActual);
  if (!parsedId.success || !parsedEstado.success) {
    return { ok: false, error: "Parámetros de producto inválidos." };
  }
  if (parsedEstado.data === "borrado") {
    return {
      ok: false,
      error: "No se puede modificar un producto eliminado.",
    };
  }

  const nuevoEstado = parsedEstado.data === "activo" ? "pausado" : "activo";
  const auditAction =
    nuevoEstado === "pausado" ? "PRODUCT_PAUSE" : "PRODUCT_RESUME";

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    try {
      await fetchAdminJson(
        "seller",
        `/api/admin/productos/${encodeURIComponent(parsedId.data)}`,
        {
          method: "PATCH",
          body: { estado: nuevoEstado },
          schema: productoMutationResponseSchema,
        },
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el estado del producto.";
      await registrarAuditLog({
        actorUserId,
        action: auditAction,
        targetType: "PRODUCT",
        targetId: parsedId.data,
        status: "FAILED",
        errorMsg: message,
        metadata: { nuevoEstado },
      });
      return { ok: false, error: message };
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const prodIndex = mockProductos.findIndex((p) => p.id === parsedId.data);
    if (prodIndex > -1) {
      mockProductos[prodIndex].estado = nuevoEstado;
    }
  }

  await registrarAuditLog({
    actorUserId,
    action: auditAction,
    targetType: "PRODUCT",
    targetId: parsedId.data,
    status: "SUCCESS",
    metadata: { nuevoEstado },
  });

  revalidatePath("/productos");
  revalidatePath(`/productos/${parsedId.data}`);
  revalidatePath("/auditoria");
  return { ok: true };
}

export async function borrarProducto(id: string): Promise<ActionResult> {
  const { userId: actorUserId } = await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Identificador de producto inválido." };
  }

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    try {
      await fetchAdminJson(
        "seller",
        `/api/admin/productos/${encodeURIComponent(parsedId.data)}`,
        {
          method: "DELETE",
          schema: productoMutationResponseSchema,
        },
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el producto.";
      await registrarAuditLog({
        actorUserId,
        action: "PRODUCT_DELETE",
        targetType: "PRODUCT",
        targetId: parsedId.data,
        status: "FAILED",
        errorMsg: message,
      });
      return { ok: false, error: message };
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const prodIndex = mockProductos.findIndex((p) => p.id === parsedId.data);
    if (prodIndex > -1) {
      mockProductos[prodIndex].estado = "borrado";
    }
  }

  await registrarAuditLog({
    actorUserId,
    action: "PRODUCT_DELETE",
    targetType: "PRODUCT",
    targetId: parsedId.data,
    status: "SUCCESS",
  });

  revalidatePath("/productos");
  revalidatePath(`/productos/${parsedId.data}`);
  revalidatePath("/auditoria");
  return { ok: true };
}
