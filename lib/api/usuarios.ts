import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { isRealApiEnabled, validateRealApiEnv } from "@/lib/env";
import {
  type ActionResult,
  apiObjectSchema,
  fetchAdminJsonOrNull,
} from "@/lib/api/http";
import { idSchema, rolCambioSchema } from "@/lib/validation/schemas";

interface ClerkUserMetadata {
  rol?: string;
}

function mapearRolDesdeMetadata(publicMetadata: unknown): RolUsuario {
  const rolRaw = (publicMetadata as ClerkUserMetadata | undefined)?.rol
    ?.trim()
    .toUpperCase();

  switch (rolRaw) {
    case "ADMIN":
      return "Admin";
    case "SELLER":
    case "VENDEDOR":
      return "Vendedor";
    case "SOPORTE":
    case "SUPPORT":
      return "Soporte";
    default:
      return "Comprador";
  }
}

export interface UsuarioResumen {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  estado: "Activo" | "Bloqueado";
  fechaRegistro: string;
}

export type RolUsuario = "Comprador" | "Vendedor" | "Admin" | "Soporte";

export interface DetalleUsuarioComplete {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  estado: string;
  fechaRegistro: string;
  buyerInfo?: {
    comprasTotales: number;
    direcciones: number;
    calificacionesEnviadas: number;
    reportesEnviados: number;
    calificacionPromedio: number;
  };
  sellerInfo?: {
    productosActivos: number;
    ventasTotales: number;
    calificacion: number;
    reportesRecibidos: number;
  };
}

const buyerStatsSchema = apiObjectSchema(
  z.object({
    comprasTotales: z.number(),
    direcciones: z.number(),
  }),
);

const buyerFeedbackSchema = apiObjectSchema(
  z.object({
    calificacionesEnviadas: z.number(),
    reportesEnviados: z.number(),
    calificacionPromedioDada: z.number(),
  }),
);

const sellerStatsSchema = apiObjectSchema(
  z.object({
    productosActivos: z.number(),
    ventasTotales: z.number(),
  }),
);

const sellerFeedbackSchema = apiObjectSchema(
  z.object({
    calificacion: z.number(),
    reportesRecibidos: z.number(),
  }),
);

function isClerkNotFoundError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status?: number }).status === 404
  );
}

export async function obtenerUsuarios(): Promise<UsuarioResumen[]> {
  await requireAdmin();

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    const client = await clerkClient();
    const response = await client.users.getUserList();

    return response.data.map((user) => {
      const emailPrincipal =
        user.emailAddresses[0]?.emailAddress || "Sin email";

      const nombreCompleto =
        `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
        "Usuario Sin Nombre";

      const estado = user.banned ? "Bloqueado" : "Activo";
      const rol = mapearRolDesdeMetadata(user.publicMetadata);

      return {
        id: user.id,
        nombre: nombreCompleto,
        email: emailPrincipal,
        rol,
        estado,
        fechaRegistro: new Date(user.createdAt).toISOString(),
      };
    });
  }

  return obtenerUsuariosMock();
}

async function obtenerUsuariosMock(): Promise<UsuarioResumen[]> {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return [
    {
      id: "user_2X9aB1",
      nombre: "Nicolás Comprador",
      email: "nico@ejemplo.com",
      rol: "Comprador",
      estado: "Activo",
      fechaRegistro: "2026-01-15",
    },
    {
      id: "user_3Y8cC2",
      nombre: "Aromas VIP",
      email: "ventas@aromasvip.com",
      rol: "Vendedor",
      estado: "Activo",
      fechaRegistro: "2026-02-10",
    },
    {
      id: "user_4Z7dD3",
      nombre: "Usuario Bloqueado",
      email: "scammer@ejemplo.com",
      rol: "Vendedor",
      estado: "Bloqueado",
      fechaRegistro: "2026-03-01",
    },
    {
      id: "user_5W6eE4",
      nombre: "Martina Tester",
      email: "martina@ejemplo.com",
      rol: "Comprador",
      estado: "Activo",
      fechaRegistro: "2026-06-20",
    },
  ];
}

export async function obtenerDetalleUsuario(
  id: string,
): Promise<DetalleUsuarioComplete | null> {
  await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return null;

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    return obtenerDetalleUsuarioReal(parsedId.data);
  }

  return obtenerDetalleUsuarioMock(parsedId.data);
}

async function obtenerDetalleUsuarioReal(
  id: string,
): Promise<DetalleUsuarioComplete | null> {
  const client = await clerkClient();
  let user;
  try {
    user = await client.users.getUser(id);
  } catch (error) {
    if (isClerkNotFoundError(error)) {
      return null;
    }
    throw error;
  }

  const emailPrincipal = user.emailAddresses[0]?.emailAddress || "Sin email";
  const nombreCompleto =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
    "Usuario Sin Nombre";
  const estado = user.banned ? "Bloqueado" : "Activo";
  const rol = mapearRolDesdeMetadata(user.publicMetadata);

  const encodedId = encodeURIComponent(id);

  const [buyerStats, buyerFeedback, sellerStats, sellerFeedback] =
    await Promise.all([
      fetchAdminJsonOrNull("buyer", `/api/admin/usuarios/${encodedId}`, {
        schema: buyerStatsSchema,
      }),
      fetchAdminJsonOrNull(
        "feedback",
        `/api/admin/compradores/${encodedId}/metricas`,
        { schema: buyerFeedbackSchema },
      ),
      fetchAdminJsonOrNull("seller", `/api/admin/vendedores/${encodedId}`, {
        schema: sellerStatsSchema,
      }),
      fetchAdminJsonOrNull(
        "feedback",
        `/api/admin/vendedores/${encodedId}/metricas`,
        { schema: sellerFeedbackSchema },
      ),
    ]);

  const buyerInfo =
    buyerStats || buyerFeedback
      ? {
          comprasTotales: buyerStats?.comprasTotales ?? 0,
          direcciones: buyerStats?.direcciones ?? 0,
          calificacionesEnviadas: buyerFeedback?.calificacionesEnviadas ?? 0,
          reportesEnviados: buyerFeedback?.reportesEnviados ?? 0,
          calificacionPromedio: buyerFeedback?.calificacionPromedioDada ?? 0,
        }
      : undefined;

  const sellerInfo =
    sellerStats || sellerFeedback
      ? {
          productosActivos: sellerStats?.productosActivos ?? 0,
          ventasTotales: sellerStats?.ventasTotales ?? 0,
          calificacion: sellerFeedback?.calificacion ?? 0,
          reportesRecibidos: sellerFeedback?.reportesRecibidos ?? 0,
        }
      : undefined;

  return {
    id: user.id,
    nombre: nombreCompleto,
    email: emailPrincipal,
    rol,
    estado,
    fechaRegistro: new Date(user.createdAt).toISOString(),
    buyerInfo,
    sellerInfo,
  };
}

async function obtenerDetalleUsuarioMock(
  id: string,
): Promise<DetalleUsuarioComplete | null> {
  await new Promise((resolve) => setTimeout(resolve, 400));

  const esVendedor = id.includes("3Y8") || id.includes("4Z7");

  if (esVendedor) {
    return {
      id,
      nombre: "Aromas VIP",
      email: "ventas@aromasvip.com",
      rol: "Vendedor",
      estado: id.includes("4Z7") ? "Bloqueado" : "Activo",
      fechaRegistro: "2026-02-10T10:00:00Z",
      sellerInfo: {
        productosActivos: 45,
        ventasTotales: 128,
        calificacion: 4.8,
        reportesRecibidos: id.includes("4Z7") ? 5 : 0,
      },
    };
  }

  return {
    id,
    nombre: "Nicolás Comprador",
    email: "nico@ejemplo.com",
    rol: "Comprador",
    estado: "Activo",
    fechaRegistro: "2026-01-15T10:00:00Z",
    buyerInfo: {
      comprasTotales: 15,
      direcciones: 3,
      calificacionesEnviadas: 20,
      reportesEnviados: 5,
      calificacionPromedio: 4.8,
    },
  };
}

export async function cambiarRolUsuario(
  userId: string,
  nuevoRol: "ADMIN" | "USER",
): Promise<ActionResult> {
  await requireAdmin();

  const parsedId = idSchema.safeParse(userId);
  const parsedRol = rolCambioSchema.safeParse(nuevoRol);
  if (!parsedId.success || !parsedRol.success) {
    return { ok: false, error: "Parámetros de rol inválidos." };
  }

  if (!isRealApiEnabled()) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${parsedId.data}`);
    return { ok: true };
  }

  validateRealApiEnv();
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(parsedId.data, {
      publicMetadata: {
        rol: parsedRol.data,
      },
    });

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${parsedId.data}`);
    return { ok: true };
  } catch (error) {
    console.error("Error al cambiar rol:", error);
    return { ok: false, error: "No se pudo actualizar el rol del usuario." };
  }
}

export async function toggleEstadoUsuario(
  userId: string,
  estadoActual: string,
): Promise<ActionResult> {
  await requireAdmin();

  const parsedId = idSchema.safeParse(userId);
  if (!parsedId.success) {
    return { ok: false, error: "Identificador de usuario inválido." };
  }

  if (!isRealApiEnabled()) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${parsedId.data}`);
    return { ok: true };
  }

  validateRealApiEnv();
  try {
    const client = await clerkClient();

    if (estadoActual === "Activo") {
      await client.users.banUser(parsedId.data);
    } else {
      await client.users.unbanUser(parsedId.data);
    }

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${parsedId.data}`);
    return { ok: true };
  } catch (error) {
    console.error("Error al cambiar estado:", error);
    return { ok: false, error: "No se pudo actualizar el estado del usuario." };
  }
}
