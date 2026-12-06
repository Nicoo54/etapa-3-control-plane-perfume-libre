export interface ServicioStatus {
  nombre: string;
  estado: "operativo" | "degradado" | "caido";
  ping: string;
}

export interface MetricasDashboard {
  usuariosActivos: string;
  productosCatalogo: string;
  ordenesHoy: string;
  reportesPendientes: string;
}
