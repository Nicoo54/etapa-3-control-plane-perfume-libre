import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { registrarAuditLog } from "@/lib/audit/logger";
import { isRealApiEnabled, validateRealApiEnv } from "@/lib/env";
import {
  type ActionResult,
  apiObjectSchema,
  fetchAdminJsonOrNull,
} from "@/lib/api/http";
import {
  idSchema,
  limitSchema,
  pageSchema,
  rolCambioSchema,
  searchQuerySchema,
} from "@/lib/validation/schemas";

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

export interface FiltrosUsuariosParams {
  page?: number;
  limit?: number;
  q?: string;
}

export interface RespuestaUsuariosPaginados {
  usuarios: UsuarioResumen[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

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

export async function obtenerUsuarios(
  params: FiltrosUsuariosParams = {},
): Promise<RespuestaUsuariosPaginados> {
  await requireAdmin();

  const page = pageSchema.parse(params.page);
  const limit = limitSchema.parse(params.limit);
  const q = searchQuerySchema.parse(params.q);
  const offset = (page - 1) * limit;

  const client = await clerkClient();
  const response = await client.users.getUserList({
    limit,
    offset,
    query: q || undefined,
  });

  const usuarios: UsuarioResumen[] = response.data.map((user) => {
    const emailPrincipal = user.emailAddresses[0]?.emailAddress || "Sin email";

    const nombreCompleto =
      `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
      "Usuario Sin Nombre";

    const estado: "Activo" | "Bloqueado" = user.banned ? "Bloqueado" : "Activo";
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

  const totalCount = response.totalCount;
  const totalPages = Math.ceil(totalCount / limit) || 1;

  return {
    usuarios,
    totalCount,
    totalPages,
    currentPage: page,
  };
}

export async function obtenerDetalleUsuario(
  id: string,
): Promise<DetalleUsuarioComplete | null> {
  await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return null;

  const client = await clerkClient();
  let user;
  try {
    user = await client.users.getUser(parsedId.data);
  } catch (error) {
    if (isClerkNotFoundError(error)) {
      if (!isRealApiEnabled()) {
        return {
          id: parsedId.data,
          nombre: "Vendedor Genérico",
          email: "vendedor.mock@perfumelibre.local",
          rol: "Vendedor",
          estado: "Activo",
          fechaRegistro: "2026-01-15T12:00:00.000Z",
          sellerInfo: {
            productosActivos: 12,
            ventasTotales: 48,
            calificacion: 4.7,
            reportesRecibidos: 0,
          },
        };
      }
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

  if (isRealApiEnabled()) {
    validateRealApiEnv();
    const encodedId = encodeURIComponent(parsedId.data);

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

  return {
    id: user.id,
    nombre: nombreCompleto,
    email: emailPrincipal,
    rol,
    estado,
    fechaRegistro: new Date(user.createdAt).toISOString(),
    buyerInfo: {
      comprasTotales: 15,
      direcciones: 3,
      calificacionesEnviadas: 20,
      reportesEnviados: 2,
      calificacionPromedio: 4.8,
    },
    sellerInfo:
      rol === "Vendedor"
        ? {
            productosActivos: 12,
            ventasTotales: 48,
            calificacion: 4.7,
            reportesRecibidos: 0,
          }
        : undefined,
  };
}

export async function cambiarRolUsuario(
  userId: string,
  nuevoRol: "ADMIN" | "USER",
): Promise<ActionResult> {
  const { userId: actorUserId } = await requireAdmin();

  const parsedId = idSchema.safeParse(userId);
  const parsedRol = rolCambioSchema.safeParse(nuevoRol);
  if (!parsedId.success || !parsedRol.success) {
    return { ok: false, error: "Parámetros de rol inválidos." };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(parsedId.data, {
      publicMetadata: {
        rol: parsedRol.data,
      },
    });

    await registrarAuditLog({
      actorUserId,
      action: "USER_ROLE_UPDATE",
      targetType: "USER",
      targetId: parsedId.data,
      status: "SUCCESS",
      metadata: { nuevoRol: parsedRol.data },
    });

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${parsedId.data}`);
    revalidatePath("/auditoria");
    return { ok: true };
  } catch (error) {
    console.error("Error al cambiar rol:", error);
    await registrarAuditLog({
      actorUserId,
      action: "USER_ROLE_UPDATE",
      targetType: "USER",
      targetId: parsedId.data,
      status: "FAILED",
      errorMsg:
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el rol del usuario.",
      metadata: { nuevoRol: parsedRol.data },
    });
    return { ok: false, error: "No se pudo actualizar el rol del usuario." };
  }
}

export async function toggleEstadoUsuario(
  userId: string,
  estadoActual: string,
): Promise<ActionResult> {
  const { userId: actorUserId } = await requireAdmin();

  const parsedId = idSchema.safeParse(userId);
  if (!parsedId.success) {
    return { ok: false, error: "Identificador de usuario inválido." };
  }

  const action = estadoActual === "Activo" ? "USER_BAN" : "USER_UNBAN";

  try {
    const client = await clerkClient();

    if (estadoActual === "Activo") {
      await client.users.banUser(parsedId.data);
    } else {
      await client.users.unbanUser(parsedId.data);
    }

    await registrarAuditLog({
      actorUserId,
      action,
      targetType: "USER",
      targetId: parsedId.data,
      status: "SUCCESS",
    });

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${parsedId.data}`);
    revalidatePath("/auditoria");
    return { ok: true };
  } catch (error) {
    console.error("Error al cambiar estado:", error);
    await registrarAuditLog({
      actorUserId,
      action,
      targetType: "USER",
      targetId: parsedId.data,
      status: "FAILED",
      errorMsg:
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el estado del usuario.",
    });
    return { ok: false, error: "No se pudo actualizar el estado del usuario." };
  }
}
