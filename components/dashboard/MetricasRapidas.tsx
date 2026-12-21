import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  Package,
  ShoppingBag,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { obtenerMetricasGlobales } from "@/lib/api/dashboard";

export async function MetricasRapidas() {
  const metricas = await obtenerMetricasGlobales();

  const tarjetas = [
    {
      titulo: "Usuarios Activos",
      valor: metricas.usuariosActivos,
      icono: <Users className="w-4 h-4 text-blue-500" />,
      link: "/usuarios",
      textoLink: "Gestionar Usuarios",
      alerta: false,
    },
    {
      titulo: "Catálogo",
      valor: metricas.productosCatalogo,
      icono: <Package className="w-4 h-4 text-emerald-500" />,
      link: "/productos",
      textoLink: "Moderar Publicaciones",
      alerta: false,
    },
    {
      titulo: "Órdenes Hoy",
      valor: metricas.ordenesHoy,
      icono: <ShoppingBag className="w-4 h-4 text-indigo-500" />,
      link: "/ordenes",
      textoLink: "Ver Transacciones",
      alerta: false,
    },
    {
      titulo: "Reportes Pendientes",
      valor: metricas.reportesPendientes,
      icono: <ShieldAlert className="w-4 h-4 text-destructive" />,
      link: "/moderacion",
      textoLink: "Revisar Cola",
      alerta: metricas.reportesPendientes !== "0",
    },
  ];

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-mono uppercase tracking-wider text-muted-foreground">
        Accesos Rápidos
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tarjetas.map((tarjeta) => (
          <Card
            key={tarjeta.titulo}
            className={`transition-colors hover:border-border ${
              tarjeta.alerta
                ? "border-destructive/50 bg-destructive/5"
                : "bg-card"
            }`}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-1">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tarjeta.titulo}
              </CardTitle>
              {tarjeta.icono}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tabular-nums mb-3">
                {tarjeta.valor}
              </div>
              <Link
                href={tarjeta.link}
                className={buttonVariants({
                  variant: tarjeta.alerta ? "destructive" : "outline",
                  size: "sm",
                  className: "w-full text-xs",
                })}
              >
                {tarjeta.textoLink} <ArrowRight className="w-3 h-3 ml-1.5" />
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
