import "server-only";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";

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

export async function obtenerOrdenes(
  params: FiltrosOrdenesParams = {},
): Promise<RespuestaOrdenesPaginadas> {
  await requireAdmin();
  const {
    page = 1,
    limit = 8,
    q = "",
    estadoPago = "todos",
    estadoEnvio = "todos",
  } = params;

  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.BUYER_API_URL}/api/admin/ordenes?page=${page}&limit=${limit}&q=${q}&estadoPago=${estadoPago}&estadoEnvio=${estadoEnvio}`,
      );
      return await res.json();
    } catch (error) {
      console.warn("Fallo real, usando mocks de órdenes:", error);
      return obtenerOrdenesMock(params);
    }
  }

  return obtenerOrdenesMock(params);
}

export async function obtenerDetalleOrden(
  id: string,
): Promise<OrdenDetalle | null> {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.BUYER_API_URL}/admin/ordenes/${id}`,
      );
      if (!res.ok) throw new Error("Error al obtener detalle de orden");
      return await res.json();
    } catch (error) {
      console.warn("Fallo real, usando mock de detalle de orden:", error);
      return obtenerDetalleOrdenMock(id);
    }
  }
  return obtenerDetalleOrdenMock(id);
}

async function obtenerOrdenesMock(
  params: FiltrosOrdenesParams,
): Promise<RespuestaOrdenesPaginadas> {
  const {
    page = 1,
    limit = 8,
    q = "",
    estadoPago = "todos",
    estadoEnvio = "todos",
  } = params;

  await new Promise((resolve) => setTimeout(resolve, 300));

  const todasLasOrdenes: OrdenResumen[] = [
    {
      id: "ord_101",
      compradorId: "user_2X9aB1",
      vendedorId: "user_3Y8cC2",
      fecha: "2026-03-01T10:00:00Z",
      total: 45000,
      estadoPago: "Pagado",
      estadoEnvio: "Entregado",
    },
    {
      id: "ord_102",
      compradorId: "user_5W6eE4",
      vendedorId: "user_3Y8cC2",
      fecha: "2026-03-05T14:30:00Z",
      total: 82000,
      estadoPago: "Pendiente",
      estadoEnvio: "Pendiente",
    },
    {
      id: "ord_103",
      compradorId: "user_2X9aB1",
      vendedorId: "user_4Z7dD3",
      fecha: "2026-04-08T11:20:00Z",
      total: 120000,
      estadoPago: "Pagado",
      estadoEnvio: "En Tránsito",
    },
    {
      id: "ord_104",
      compradorId: "user_5W6eE4",
      vendedorId: "user_4Z7dD3",
      fecha: "2026-03-09T09:15:00Z",
      total: 35000,
      estadoPago: "Reembolsado",
      estadoEnvio: "Pendiente",
    },
  ];

  let filtradas = todasLasOrdenes;
  const query = q.toLowerCase().trim();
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
  await new Promise((resolve) => setTimeout(resolve, 500));
  return {
    id,
    compradorId: "user_2X9aB1",
    vendedorId: "user_3Y8cC2",
    fecha: new Date().toISOString(),
    total: 125000,
    estadoPago: id === "ord_1002" ? "Pendiente" : "Pagado",
    estadoEnvio: id === "ord_1003" ? "Entregado" : "En Tránsito",
    items: [
      {
        productoId: "prod_1",
        nombre: "Dior Sauvage 100ml",
        cantidad: 1,
        precio: 120000,
        imagenUrl: "/images/dior-sauvage.jpg",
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

export async function cancelarOrden(id: string) {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.BUYER_API_URL}/admin/ordenes/${id}/cancelar`,
        {
          method: "POST",
          headers: { "x-api-key": process.env.BUYER_API_KEY || "" },
        },
      );
      if (!res.ok) throw new Error("Error al cancelar");
    } catch (error) {
      console.error("Error cancelando la orden:", error);
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  revalidatePath(`/ordenes/${id}`);
  revalidatePath("/ordenes");
}

export async function reembolsarOrden(id: string) {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.PAYMENTS_API_URL}/api/admin/payments/${id}/refund`,
        {
          method: "POST",
          headers: { "x-api-key": process.env.PAYMENTS_API_KEY || "" },
        },
      );
      if (!res.ok) return { success: false, error: "Fallo en Payments API" };
    } catch (error) {
      console.error("Error reembolsando la orden:", error);
      return { success: false, error: "Fallo en Payments API" };
    }
  } else {
    console.log(`[MOCK] Orden ${id} marcada como Reembolsada.`);
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { success: true };
  }

  revalidatePath(`/ordenes/${id}`);
  revalidatePath("/ordenes");
  return { success: true };
}

export async function activarOrden(id: string) {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const res = await fetch(
        `${process.env.BUYER_API_URL}/admin/ordenes/${id}/activar`,
        {
          method: "POST",
          headers: { "x-api-key": process.env.BUYER_API_KEY || "" },
        },
      );
      if (!res.ok) throw new Error("Error al activar");
    } catch (error) {
      console.error("Error activando la orden:", error);
    }
  } else {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  revalidatePath(`/ordenes/${id}`);
  revalidatePath("/ordenes");
}
