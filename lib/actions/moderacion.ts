"use server";

import { requireAdmin } from "@/lib/auth/require-admin";
import { ejecutarModeracion as ejecutarModeracionDal } from "@/lib/api/moderacion";
import type { ActionResult } from "@/lib/api/http";

export async function ejecutarModeracion(
  idReporte: string,
  decision: "RECHAZAR" | "OCULTAR" | "ELIMINAR",
): Promise<ActionResult> {
  await requireAdmin();
  return ejecutarModeracionDal(idReporte, decision);
}
