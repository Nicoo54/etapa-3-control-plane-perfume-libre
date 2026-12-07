import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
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

const mockProductos: ProductoResumen[] = [
  {
    id: "prod_101",
    titulo: "Sauvage Eau de Parfum",
    marca: "Dior",
    precio: 210000,
    stock: 45,
    estado: "activo",
    vendedorId: "user_3Y8cC2",
    vendedorNombre: "Aromas VIP",
    imagenUrl: "",
  },
  {
    id: "prod_102",
    titulo: "Invictus Victory",
    marca: "Paco Rabanne",
    precio: 185000,
    stock: 12,
    estado: "activo",
    vendedorId: "user_3Y8cC2",
    vendedorNombre: "Aromas VIP",
    imagenUrl: "",
  },
  {
    id: "prod_103",
    titulo: "La Vie Est Belle",
    marca: "Lancôme",
    precio: 195000,
    stock: 0,
    estado: "pausado",
    vendedorId: "user_9A1bC3",
    vendedorNombre: "Perfumería Sur",
    imagenUrl: "",
  },
  {
    id: "prod_104",
    titulo: "One Million Royal",
    marca: "Paco Rabanne",
    precio: 175000,
    stock: 5,
    estado: "borrado",
    vendedorId: "user_4Z7dD3",
    vendedorNombre: "Usuario Fake",
    imagenUrl: "",
  },
  {
    id: "prod_105",
    titulo: "Acqua Di Gio Profondo",
    marca: "Giorgio Armani",
    precio: 220000,
    stock: 8,
    estado: "activo",
    vendedorId: "user_3Y8cC2",
    vendedorNombre: "Aromas VIP",
    imagenUrl: "",
  },
  {
    id: "prod_106",
    titulo: "CH Men Privé",
    marca: "Carolina Herrera",
    precio: 165000,
    stock: 2,
    estado: "activo",
    vendedorId: "user_9A1bC3",
    vendedorNombre: "Perfumería Sur",
    imagenUrl: "",
  },
];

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
  await requireAdmin();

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
      return { ok: false, error: message };
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const prodIndex = mockProductos.findIndex((p) => p.id === parsedId.data);
    if (prodIndex > -1) {
      mockProductos[prodIndex].estado = nuevoEstado;
    }
  }

  revalidatePath("/productos");
  revalidatePath(`/productos/${parsedId.data}`);
  return { ok: true };
}

export async function borrarProducto(id: string): Promise<ActionResult> {
  await requireAdmin();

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
      return { ok: false, error: message };
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const prodIndex = mockProductos.findIndex((p) => p.id === parsedId.data);
    if (prodIndex > -1) {
      mockProductos[prodIndex].estado = "borrado";
    }
  }

  revalidatePath("/productos");
  revalidatePath(`/productos/${parsedId.data}`);
  return { ok: true };
}
