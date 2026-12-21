"use server";

import { requireAdmin } from "@/lib/auth/require-admin";
import {
  cancelarOrden as cancelarOrdenDal,
  reembolsarOrden as reembolsarOrdenDal,
} from "@/lib/api/ordenes";

export async function cancelarOrden(id: string) {
  await requireAdmin();
  return cancelarOrdenDal(id);
}

export async function reembolsarOrden(id: string) {
  await requireAdmin();
  return reembolsarOrdenDal(id);
}
