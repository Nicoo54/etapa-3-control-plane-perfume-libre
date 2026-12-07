import "server-only";
import { z } from "zod";
import { getServiceConfig, type ServiceName } from "@/lib/env";

const DEFAULT_TIMEOUT_MS = 5000;

export type ActionResult<T = void> = T extends void
  ? { ok: true } | { ok: false; error: string }
  : { ok: true; data: T } | { ok: false; error: string };

export class ApiError extends Error {
  constructor(
    public readonly service: ServiceName,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Acepta un objeto JSON estándar `{ ... }` y, por compatibilidad defensiva,
 * desenvuelve respuestas heredadas de un único elemento `[ { ... } ]`.
 */
export function apiObjectSchema<T extends z.ZodTypeAny>(schema: T) {
  return z.union([
    schema,
    z
      .array(schema)
      .length(1)
      .transform(([item]) => item),
  ]);
}

export interface FetchAdminOptions<T extends z.ZodTypeAny> {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  schema: T;
  timeoutMs?: number;
}

async function executeAdminFetch<T extends z.ZodTypeAny>(
  service: ServiceName,
  path: string,
  options: FetchAdminOptions<T>,
  allowNotFound: boolean,
): Promise<z.infer<T> | null> {
  const { baseUrl, apiKey } = getServiceConfig(service);
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${baseUrl}${cleanPath}`);

  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: Record<string, string> = {
    "x-api-key": apiKey,
  };

  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    serializedBody = JSON.stringify(options.body);
  }

  const response = await fetch(url.toString(), {
    method: options.method ?? "GET",
    headers,
    body: serializedBody,
    cache: "no-store",
    signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
  });

  if (allowNotFound && response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new ApiError(
      service,
      response.status,
      `Error ${response.status} al consultar ${service} (${cleanPath})`,
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new ApiError(
      service,
      response.status,
      `Respuesta JSON inválida desde ${service} (${cleanPath})`,
    );
  }

  const parsed = options.schema.safeParse(rawJson);
  if (!parsed.success) {
    throw new ApiError(
      service,
      response.status,
      `Contrato inválido desde ${service} (${cleanPath}): ${parsed.error.issues[0]?.message ?? "formato inesperado"}`,
    );
  }

  return parsed.data;
}

export async function fetchAdminJson<T extends z.ZodTypeAny>(
  service: ServiceName,
  path: string,
  options: FetchAdminOptions<T>,
): Promise<z.infer<T>> {
  const data = await executeAdminFetch(service, path, options, false);
  if (data === null) {
    throw new ApiError(service, 500, `Respuesta vacía inesperada de ${service}`);
  }
  return data;
}

export async function fetchAdminJsonOrNull<T extends z.ZodTypeAny>(
  service: ServiceName,
  path: string,
  options: FetchAdminOptions<T>,
): Promise<z.infer<T> | null> {
  return executeAdminFetch(service, path, options, true);
}

export async function pingServiceHealth(
  service: ServiceName,
  nombre: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<{
  nombre: string;
  estado: "operativo" | "degradado" | "caido";
  ping: string;
}> {
  const { baseUrl } = getServiceConfig(service);
  const start = performance.now();

  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });

    const pingMs = Math.round(performance.now() - start);
    let estado: "operativo" | "degradado" | "caido" = "operativo";

    if (!res.ok) {
      estado = "caido";
    } else if (pingMs > 3000) {
      estado = "degradado";
    }

    return {
      nombre,
      estado,
      ping: `${pingMs}ms`,
    };
  } catch {
    return {
      nombre,
      estado: "caido",
      ping: "Timeout",
    };
  }
}
