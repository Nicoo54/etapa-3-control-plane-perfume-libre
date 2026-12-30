import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  AlertOctagon,
  ArrowRight,
  BadgeDollarSign,
  ShieldAlert,
  Truck,
  CheckCircle,
  ActivitySquare,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { obtenerAlertasActivas } from "@/lib/api/alertas";

export const dynamic = "force-dynamic";

export default async function AlertasPage() {
  const alertas = await obtenerAlertasActivas();

  const iconosPorTipo = {
    LOGISTICA: <Truck className="w-5 h-5 text-blue-500" />,
    PRECIO: <BadgeDollarSign className="w-5 h-5 text-amber-500" />,
    MODERACION: <ShieldAlert className="w-5 h-5 text-red-500" />,
    SEGURIDAD: <ActivitySquare className="w-5 h-5 text-purple-500" />,
  };

  const badgeSeveridad = {
    ALTA: "bg-red-500/10 text-red-800 border-red-500/20 dark:text-red-300",
    MEDIA: "bg-amber-500/10 text-amber-800 border-amber-500/20 dark:text-amber-300",
    BAJA: "bg-blue-500/10 text-blue-800 border-blue-500/20 dark:text-blue-300",
  };

  const alertasOrdenadas = [...alertas].sort((a, b) => {
    const pesos = { ALTA: 3, MEDIA: 2, BAJA: 1 };
    return pesos[b.severidad] - pesos[a.severidad];
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-border/60 pb-4">
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          Monitoreo de Anomalías
          {alertas.length > 0 && (
            <span className="flex h-2.5 w-2.5 relative ml-1">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-destructive"></span>
            </span>
          )}
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Detección automática de fraudes, problemas logísticos y comportamiento
          tóxico.
        </p>
      </div>

      {alertasOrdenadas.length === 0 ? (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center h-48 text-muted-foreground">
            <CheckCircle className="w-10 h-10 mb-3 text-emerald-500 opacity-50" />
            <p className="font-medium">
              El ecosistema está operando con normalidad.
            </p>
            <p className="text-sm">
              No se detectaron anomalías en los escaneos recientes.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {alertasOrdenadas.map((alerta) => (
            <Card
              key={alerta.id}
              className={cn(
                "overflow-hidden transition-all hover:shadow-md",
                alerta.severidad === "ALTA"
                  ? "border-l-4 border-l-destructive"
                  : "border-l-4 border-l-amber-500",
              )}
            >
              <CardContent className="p-0">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 gap-4">
                  {/* Info Principal */}
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-muted rounded-full shrink-0">
                      {iconosPorTipo[alerta.tipo] || (
                        <AlertOctagon className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h2 className="font-semibold text-foreground">
                          {alerta.titulo}
                        </h2>
                        <Badge
                          variant="outline"
                          className={badgeSeveridad[alerta.severidad]}
                        >
                          Prioridad {alerta.severidad}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {alerta.descripcion}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2 font-mono">
                        ID Detección: {alerta.id} • Ref: {alerta.entidadId}
                      </p>
                    </div>
                  </div>

                  {/* Call to Action */}
                  <div className="shrink-0 w-full sm:w-auto">
                    <Link
                      href={alerta.accionUrl}
                      className={cn(
                        buttonVariants({
                          variant:
                            alerta.severidad === "ALTA"
                              ? "default"
                              : "secondary",
                        }),
                        "w-full sm:w-auto",
                      )}
                    >
                      Investigar Caso <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
