"use server";

import { requireAdmin } from "@/lib/auth/require-admin";
import {
  toggleEstadoProducto as toggleEstadoProductoDal,
  borrarProducto as borrarProductoDal,
} from "@/lib/api/productos";

export async function toggleEstadoProducto(
  id: string,
  estadoActual: "activo" | "pausado" | "borrado",
) {
  await requireAdmin();
  return toggleEstadoProductoDal(id, estadoActual);
}

export async function borrarProducto(id: string) {
  await requireAdmin();
  return borrarProductoDal(id);
}
