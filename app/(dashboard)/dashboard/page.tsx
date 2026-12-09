import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SystemStatusWidget } from "@/components/dashboard/SystemStatusWidget";
import { MetricasRapidas } from "@/components/dashboard/MetricasRapidas";

export const dynamic = "force-dynamic";

export default function GeneralPage() {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-border/60 pb-4">
        <h1 className="text-2xl font-semibold text-foreground tracking-tight">
          Resumen Operativo
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Estado en tiempo real de microservicios, órdenes y cola de moderación.
        </p>
      </div>

      <SystemStatusWidget />

      <MetricasRapidas />

      <Card className="border-l-2 border-l-accent bg-card">
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between py-2 gap-4">
          <div>
            <h3 className="font-semibold text-base flex items-center gap-2 text-foreground">
              <ShieldAlert className="w-4 h-4 text-accent" />
              Motor de Anomalías Activado
            </h3>
            <CardDescription className="mt-1 text-xs sm:text-sm">
              El sistema de escaneo automático está monitoreando precios
              inusuales, fraudes logísticos y comportamiento sospechoso en
              tiempo real.
            </CardDescription>
          </div>
          <Link
            href="/alertas"
            className={buttonVariants({
              variant: "default",
              size: "sm",
              className: "w-full sm:w-auto shrink-0",
            })}
          >
            Ver Panel de Alertas
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
