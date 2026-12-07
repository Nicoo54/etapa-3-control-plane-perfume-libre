import "server-only";
import { z } from "zod";

export type ServiceName = "buyer" | "seller" | "feedback" | "shipping";

export interface ServiceConfig {
  baseUrl: string;
  apiKey: string;
}

const urlSchema = z.string().trim().url();
const keySchema = z.string().trim().min(1);

/**
 * Normaliza la URL base del microservicio removiendo barras finales y un sufijo `/api`
 * redundante para que todas las rutas se construyan uniformemente desde el origen (`/api/...`).
 */
export function normalizeServiceBaseUrl(rawUrl: string): string {
  const parsed = urlSchema.parse(rawUrl);
  return parsed.replace(/\/+$/, "").replace(/\/api$/i, "");
}

export function isRealApiEnabled(): boolean {
  return process.env.USE_REAL_API === "true";
}

const SERVICE_ENV_MAP: Record<
  ServiceName,
  { urlVar: string; keyVar: string; label: string }
> = {
  buyer: {
    urlVar: "BUYER_API_URL",
    keyVar: "BUYER_API_KEY",
    label: "Buyer App",
  },
  seller: {
    urlVar: "SELLER_API_URL",
    keyVar: "SELLER_API_KEY",
    label: "Seller App",
  },
  feedback: {
    urlVar: "FEEDBACK_API_URL",
    keyVar: "FEEDBACK_API_KEY",
    label: "Feedback App",
  },
  shipping: {
    urlVar: "SHIPPING_API_URL",
    keyVar: "SHIPPING_API_KEY",
    label: "Shipping API",
  },
};

export function getServiceConfig(service: ServiceName): ServiceConfig {
  const meta = SERVICE_ENV_MAP[service];
  const rawUrl = process.env[meta.urlVar];
  const rawKey = process.env[meta.keyVar];

  const parsedUrl = urlSchema.safeParse(rawUrl);
  if (!parsedUrl.success) {
    throw new Error(
      `Configuración inválida para ${meta.label}: falta o es inválida la variable ${meta.urlVar}.`,
    );
  }

  const parsedKey = keySchema.safeParse(rawKey);
  if (!parsedKey.success) {
    throw new Error(
      `Configuración inválida para ${meta.label}: falta la variable ${meta.keyVar}.`,
    );
  }

  return {
    baseUrl: normalizeServiceBaseUrl(parsedUrl.data),
    apiKey: parsedKey.data,
  };
}

export function validateRealApiEnv(): void {
  if (!isRealApiEnabled()) return;

  const clerkSchema = z.object({
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: keySchema,
    CLERK_SECRET_KEY: keySchema,
  });

  const clerkResult = clerkSchema.safeParse({
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
  });

  if (!clerkResult.success) {
    throw new Error(
      "Configuración inválida: faltan claves de Clerk requeridas.",
    );
  }

  (Object.keys(SERVICE_ENV_MAP) as ServiceName[]).forEach((service) => {
    getServiceConfig(service);
  });
}
