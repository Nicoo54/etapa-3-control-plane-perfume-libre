"use server";

import { requireAdmin } from "@/lib/auth/require-admin";
import {
  cambiarRolUsuario as cambiarRolUsuarioDal,
  toggleEstadoUsuario as toggleEstadoUsuarioDal,
} from "@/lib/api/usuarios";

export async function cambiarRolUsuario(
  userId: string,
  nuevoRol: "ADMIN" | "USER",
) {
  await requireAdmin();
  return cambiarRolUsuarioDal(userId, nuevoRol);
}

export async function toggleEstadoUsuario(
  userId: string,
  estadoActual: string,
) {
  await requireAdmin();
  return toggleEstadoUsuarioDal(userId, estadoActual);
}
