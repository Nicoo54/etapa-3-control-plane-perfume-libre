import { z } from "zod";
import { ESTADOS_ORDEN, ESTADOS_PAGO } from "@/lib/order-utils";

export const idSchema = z
  .string()
  .trim()
  .min(1, "ID requerido")
  .max(128, "ID demasiado largo")
  .regex(/^[a-zA-Z0-9_-]+$/, "Formato de ID inválido");

export const pageSchema = z.coerce.number().int().min(1).max(10000).catch(1);

export const limitSchema = z.coerce.number().int().min(1).max(100).catch(8);

export const searchQuerySchema = z.string().trim().max(200).catch("");

export const estadoPagoFiltroSchema = z
  .enum(["todos", ...ESTADOS_PAGO])
  .catch("todos");

export const estadoEnvioFiltroSchema = z
  .enum(["todos", ...ESTADOS_ORDEN])
  .catch("todos");

export const estadoProductoFiltroSchema = z
  .enum(["todos", "activo", "pausado", "borrado"])
  .catch("todos");

export const estadoProductoActualSchema = z.enum([
  "activo",
  "pausado",
  "borrado",
]);

export const motivoReporteFiltroSchema = z
  .enum([
    "todos",
    "INAPROPIADO",
    "FALSO_NO_APLICA",
    "SPAM",
    "LENGUAJE_OFENSIVO",
  ])
  .catch("todos");

export const decisionModeracionSchema = z.enum([
  "RECHAZAR",
  "OCULTAR",
  "ELIMINAR",
]);

export const rolCambioSchema = z.enum(["ADMIN", "USER"]);
