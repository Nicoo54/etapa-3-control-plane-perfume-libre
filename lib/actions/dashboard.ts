"use server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { obtenerEstadoServicios as obtenerEstadoServiciosDal } from "@/lib/api/dashboard";
import type { ServicioStatus } from "@/lib/types/dashboard";

export async function obtenerEstadoServicios(): Promise<ServicioStatus[]> {
  await requireAdmin();
  return obtenerEstadoServiciosDal();
}
