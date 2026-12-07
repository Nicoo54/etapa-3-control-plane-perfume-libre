import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function centavosAPesos(centavos: number): number {
  return centavos / 100;
}

export function formatearDinero(montoEnCentavos: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(centavosAPesos(montoEnCentavos));
}

export function buildPageQueryHref(
  params: Record<string, string | number | undefined>,
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== "todos") {
      sp.set(key, String(value));
    }
  }
  return `?${sp.toString()}`;
}

const ALLOWED_IMAGE_HOSTS = new Set([
  "images.unsplash.com",
  "www.perfumerianormy.com.ar",
]);

export function isAllowedImageUrl(url: string | undefined | null): url is string {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" && ALLOWED_IMAGE_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}
