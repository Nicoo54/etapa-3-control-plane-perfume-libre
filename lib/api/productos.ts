import "server-only";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";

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
  const { page = 1, limit = 8, q = "", estado = "todos" } = params;
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.SELLER_API_URL}/api/admin/productos?page=${page}&limit=${limit}&q=${q}&estado=${estado}`,
        {
          headers: {
            "Content-Type": "application/json",
            "x-api-key": process.env.SELLER_API_KEY || "",
          },
        },
      );
      return await res.json();
    } catch (error) {
      console.warn("Fallo API real, usando mocks:", error);
    }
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
  const useRealApi = process.env.USE_REAL_API === "true";

  if (useRealApi) {
    try {
      const res = await fetch(
        `${process.env.SELLER_API_URL}/api/admin/productos/${id}`,
        {
          headers: {
            "Content-Type": "application/json",
            "x-api-key": process.env.SELLER_API_KEY || "",
          },
        },
      );
      return await res.json();
    } catch (error) {
      console.warn("Fallo API real, usando mock:", error);
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 300));
  return mockProductos.find((p) => p.id === id) || null;
}

export async function toggleEstadoProducto(
  id: string,
  estadoActual: "activo" | "pausado" | "borrado",
) {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";
  const nuevoEstado = estadoActual === "activo" ? "pausado" : "activo";

  if (usarApiReal) {
    try {
      await fetch(`${process.env.SELLER_API_URL}/api/admin/productos/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.SELLER_API_KEY || "",
        },
        body: JSON.stringify({ estado: nuevoEstado }),
      });
    } catch (error) {
      console.error(`Error al actualizar estado del producto:`, error);
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const prodIndex = mockProductos.findIndex((p) => p.id === id);
    if (prodIndex > -1) {
      mockProductos[prodIndex].estado = nuevoEstado;
    }
  }

  revalidatePath("/productos");
  revalidatePath(`/productos/${id}`);
}

export async function borrarProducto(id: string) {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      await fetch(`${process.env.SELLER_API_URL}/api/admin/productos/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.SELLER_API_KEY || "",
        },
      });
    } catch (error) {
      console.error("Error al borrar producto:", error);
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const prodIndex = mockProductos.findIndex((p) => p.id === id);
    if (prodIndex > -1) {
      mockProductos[prodIndex].estado = "borrado";
    }
  }

  revalidatePath("/productos");
  revalidatePath(`/productos/${id}`);
}
