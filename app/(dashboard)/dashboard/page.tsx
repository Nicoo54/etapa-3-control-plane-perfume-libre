import { Card, CardContent, CardDescription } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SystemStatusWidget } from "@/components/dashboard/SystemStatusWidget";
import { MetricasRapidas } from "@/components/dashboard/MetricasRapidas";

export const dynamic = "force-dynamic";

export default function GeneralPage() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight mb-1">
          Centro de Comando
        </h1>
        <p className="text-muted-foreground">
          Visión global del estado operativo del ecosistema Perfume Libre.
        </p>
      </div>

      <SystemStatusWidget />

      <MetricasRapidas />

      <Card className="border-accent bg-accent shadow-sm">
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 gap-4">
          <div>
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-primary" />
              Motor de Anomalías Activado
            </h3>
            <CardDescription className="mt-1 text-primary">
              El sistema de escaneo automático está monitoreando precios
              inusuales, fraudes logísticos y comportamiento sospechoso en
              tiempo real.
            </CardDescription>
          </div>
          <Link
            href="/alertas"
            className={buttonVariants({
              variant: "default",
              className: "w-full sm:w-auto",
            })}
          >
            Ver Panel de Alertas
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
