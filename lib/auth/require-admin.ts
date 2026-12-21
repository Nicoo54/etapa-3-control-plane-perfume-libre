import "server-only";
import { cache } from "react";
import { auth, clerkClient } from "@clerk/nextjs/server";

export interface AdminMetadata {
  rol?: string;
}

export function isAdminMetadata(metadata: unknown): boolean {
  return (metadata as AdminMetadata | undefined)?.rol === "ADMIN";
}

/**
 * Verifica que la petición provenga de un usuario autenticado cuyo
 * `publicMetadata` en Clerk contenga `{ rol: "ADMIN" }`.
 */
export const requireAdmin = cache(async (): Promise<{ userId: string }> => {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized: se requiere una sesión activa.");
  }

  const client = await clerkClient();
  const user = await client.users.getUser(userId);

  if (!isAdminMetadata(user.publicMetadata)) {
    throw new Error("Forbidden: permisos de administrador requeridos.");
  }

  return { userId };
});
