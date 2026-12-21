export const ESTADOS_ORDEN = [
  "PENDIENTE",
  "PAGADO",
  "PREPARANDO",
  "EN_TRANSITO",
  "ENTREGADO",
  "CANCELADO",
] as const;

export type EstadoOrden = (typeof ESTADOS_ORDEN)[number];

export const ESTADOS_PAGO = ["PENDIENTE", "PAGADO"] as const;

export type EstadoPago = (typeof ESTADOS_PAGO)[number];

const LABELS_ESTADO_ORDEN: Record<EstadoOrden, string> = {
  PENDIENTE: "Pendiente de Pago",
  PAGADO: "Pagado",
  PREPARANDO: "En Preparación",
  EN_TRANSITO: "En Camino",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

const LABELS_ESTADO_PAGO: Record<EstadoPago, string> = {
  PENDIENTE: "Pendiente",
  PAGADO: "Pagado",
};

export function obtenerLabelEstadoOrden(estado: string): string {
  const normalizado = estado.trim().toUpperCase() as EstadoOrden;
  return LABELS_ESTADO_ORDEN[normalizado] ?? estado;
}

export function obtenerLabelEstadoPago(estado: string): string {
  const normalizado = estado.trim().toUpperCase() as EstadoPago;
  return LABELS_ESTADO_PAGO[normalizado] ?? estado;
}

export function getBadgePropsEstadoPago(estado: string): {
  variant: "default" | "secondary";
  label: string;
} {
  const normalizado = estado.trim().toUpperCase();
  return {
    variant: normalizado === "PAGADO" ? "default" : "secondary",
    label: obtenerLabelEstadoPago(normalizado),
  };
}

export function getBadgePropsEstadoEnvio(estado: string): {
  variant: "default" | "secondary" | "destructive" | "outline";
  className: string;
  label: string;
} {
  const normalizado = estado.trim().toUpperCase();
  const label = obtenerLabelEstadoOrden(normalizado);

  switch (normalizado) {
    case "ENTREGADO":
      return { variant: "outline", className: "", label };
    case "EN_TRANSITO":
      return {
        variant: "default",
        className: "bg-blue-600 hover:bg-blue-700 text-white",
        label,
      };
    case "PREPARANDO":
      return {
        variant: "secondary",
        className: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
        label,
      };
    case "CANCELADO":
      return { variant: "destructive", className: "", label };
    case "PAGADO":
      return { variant: "default", className: "", label };
    default:
      return { variant: "secondary", className: "", label };
  }
}
