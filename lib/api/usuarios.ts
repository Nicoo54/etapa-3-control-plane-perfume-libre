import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";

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

export interface UsuarioDetalle extends UsuarioResumen {
  buyerInfo?: {
    comprasTotales: number;
    gastadoTotal: number;
    direcciones: number;
  };
  sellerInfo?: {
    productosActivos: number;
    ventasTotales: number;
    ingresos: number;
  };
  feedbackInfo?: { calificacion: number; reportesRecibidos: number };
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

export async function obtenerUsuarios(): Promise<UsuarioResumen[]> {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const client = await clerkClient();
      const response = await client.users.getUserList();

      const usuariosMapeados: UsuarioResumen[] = response.data.map((user) => {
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
          rol: rol,
          estado: estado,
          fechaRegistro: new Date(user.createdAt).toISOString(),
        };
      });

      return usuariosMapeados;
    } catch (error) {
      console.error("Fallo al traer usuarios de Clerk, usando mocks:", error);
      return obtenerUsuariosMock();
    }
  }

  return obtenerUsuariosMock();
}

async function obtenerUsuariosMock(): Promise<UsuarioResumen[]> {
  await new Promise((resolve) => setTimeout(resolve, 600));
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
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      return await obtenerDetalleUsuarioReal(id);
    } catch (error) {
      console.error(
        `Fallo al traer usuario ${id} de Clerk, usando mock:`,
        error,
      );
      return obtenerDetalleUsuarioMock(id);
    }
  }

  return obtenerDetalleUsuarioMock(id);
}

async function obtenerDetalleUsuarioReal(id: string) {
  const client = await clerkClient();
  const user = await client.users.getUser(id);

  const emailPrincipal = user.emailAddresses[0]?.emailAddress || "Sin email";
  const nombreCompleto =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
    "Usuario Sin Nombre";
  const estado = user.banned ? "Bloqueado" : "Activo";
  const rol = mapearRolDesdeMetadata(user.publicMetadata);

  let buyerData, sellerData;

  if (rol === "Comprador") {
    const [res, resMetricas] = await Promise.all([
      fetch(`${process.env.BUYER_API_URL}/api/admin/usuarios/${id}`, {
        cache: "no-store",
      }),
      fetch(
        `${process.env.FEEDBACK_API_URL}/api/admin/compradores/${id}/metricas`,
        { cache: "no-store" },
      ),
    ]);
    if (res.ok && resMetricas.ok) {
      buyerData = (await res.json())[0];
      const metricas = (await resMetricas.json())[0];
      buyerData = { ...buyerData, ...metricas };
    }
  } else if (rol === "Vendedor") {
    const [res, resMetricas] = await Promise.all([
      fetch(`${process.env.SELLER_API_URL}/api/admin/vendedores/${id}`, {
        cache: "no-store",
      }),
      fetch(
        `${process.env.FEEDBACK_API_URL}/api/admin/vendedores/${id}/metricas`,
        { cache: "no-store" },
      ),
    ]);
    if (res.ok && resMetricas.ok) {
      sellerData = (await res.json())[0];
      const metricas = (await resMetricas.json())[0];
      sellerData = { ...sellerData, ...metricas };
    }
  }

  return {
    id: user.id,
    nombre: nombreCompleto,
    email: emailPrincipal,
    rol,
    estado,
    fechaRegistro: new Date(user.createdAt).toISOString(),
    buyerInfo: rol === "Comprador" ? buyerData : null,
    sellerInfo: rol === "Vendedor" ? sellerData : null,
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
) {
  await requireAdmin();

  if (nuevoRol !== "ADMIN" && nuevoRol !== "USER") {
    return { success: false, error: "Rol inválido" };
  }

  const usarApiReal = process.env.USE_REAL_API === "true";

  if (!usarApiReal) {
    console.log(`[MOCK] Rol cambiado a ${nuevoRol} para el usuario ${userId}`);
    await new Promise((resolve) => setTimeout(resolve, 800));
    revalidatePath("/usuarios");
    return { success: true };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        rol: nuevoRol,
      },
    });

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${userId}`);
    return { success: true };
  } catch (error) {
    console.error("Error al cambiar rol:", error);
    return { success: false, error: "No se pudo actualizar el rol" };
  }
}

export async function toggleEstadoUsuario(
  userId: string,
  estadoActual: string,
) {
  await requireAdmin();
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (!usarApiReal) {
    console.log(`[MOCK] Estado cambiado para el usuario ${userId}`);
    await new Promise((resolve) => setTimeout(resolve, 800));
    revalidatePath("/usuarios");
    return { success: true };
  }

  try {
    const client = await clerkClient();

    if (estadoActual === "Activo") {
      await client.users.banUser(userId);
    } else {
      await client.users.unbanUser(userId);
    }

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${userId}`);
    return { success: true };
  } catch (error) {
    console.error("Error al cambiar estado:", error);
    return { success: false, error: "No se pudo actualizar el estado" };
  }
}
