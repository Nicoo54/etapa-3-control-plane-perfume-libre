import { obtenerDetalleReporte } from "@/lib/api/moderacion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ShieldAlert, Star, User } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ModeracionAcciones } from "@/components/moderacion/ModeracionAcciones";
import { idSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function DetalleModeracionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const reporte = await obtenerDetalleReporte(id);
  if (!reporte) notFound();

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-4xl mx-auto">
      <Link
        href="/moderacion"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Volver a la Cola
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* COLUMNA IZQUIERDA: Contexto del Reporte */}
        <div className="md:col-span-2 space-y-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-destructive" />
                  Ticket #{reporte.idReporte.split("_")[1] || reporte.idReporte}
                </CardTitle>
                <Badge
                  variant="destructive"
                  className="bg-destructive/10 text-destructive border-destructive/20"
                >
                  {reporte.motivo.replace("_", " ")}
                </Badge>
              </div>
              <CardDescription>
                Reportado el{" "}
                {new Date(reporte.fechaReporte).toLocaleDateString("es-AR")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Comentario y Calificación */}
              <div className="p-4 bg-muted/50 border border-border/50 rounded-lg relative">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Comentario bajo revisión:
                </p>
                <div className="flex items-center gap-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${i < reporte.calificacion ? "text-amber-500 fill-amber-500" : "text-muted"}`}
                    />
                  ))}
                </div>
                <p className="text-foreground text-lg italic">
                  &ldquo;{reporte.resenaComentario}&rdquo;
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between p-3 bg-card border border-border rounded-lg text-sm">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <User className="w-4 h-4 text-destructive" /> Usuario
                    Reportado:
                  </span>
                  <Link
                    href={`/usuarios/${encodeURIComponent(reporte.usuarioReportadoId)}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {reporte.usuarioReportadoNombre ||
                      reporte.usuarioReportadoId}
                  </Link>
                </div>

                <div className="flex items-center justify-between p-3 bg-card border border-border rounded-lg text-sm">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <User className="w-4 h-4 text-muted-foreground" />{" "}
                    Denunciante:
                  </span>
                  <Link
                    href={`/usuarios/${encodeURIComponent(reporte.compradorReportanteId)}`}
                    className="font-mono text-primary hover:underline"
                  >
                    {reporte.compradorReportanteId}
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* COLUMNA DERECHA: Panel de Decisión */}
        <div className="md:col-span-1">
          <Card className="border-border shadow-sm sticky top-6">
            <CardHeader className="bg-muted/30 border-b border-border">
              <CardTitle className="text-base flex items-center gap-2">
                Panel de Decisión
              </CardTitle>
              <CardDescription>
                Seleccioná una acción para cerrar este ticket.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <ModeracionAcciones idReporte={reporte.idReporte} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
