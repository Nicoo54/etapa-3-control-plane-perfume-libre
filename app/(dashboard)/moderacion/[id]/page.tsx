import {
  ejecutarModeracion,
  obtenerDetalleReporte,
} from "@/lib/api/moderacion";
import { requireAdmin } from "@/lib/auth/require-admin";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft,
  ShieldAlert,
  Star,
  User,
  AlertTriangle,
  EyeOff,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DetalleModeracionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const reporte = await obtenerDetalleReporte(id);

  if (!reporte) notFound();

  async function handleRechazar() {
    "use server";
    await requireAdmin();
    await ejecutarModeracion(id, "RECHAZAR");
  }
  async function handleOcultar() {
    "use server";
    await requireAdmin();
    await ejecutarModeracion(id, "OCULTAR");
  }
  async function handleEliminar() {
    "use server";
    await requireAdmin();
    await ejecutarModeracion(id, "ELIMINAR");
  }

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
                  Ticket #{reporte.idReporte.split("_")[1]}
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
                    href={`/usuarios/${reporte.usuarioReportadoId}`}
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
                    href={`/usuarios/${reporte.compradorReportanteId}`}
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
            <CardContent className="p-4 space-y-3">
              {/* Opción 1: Desestimar */}
              <AlertDialog>
                <AlertDialogTrigger
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "w-full justify-start",
                  )}
                >
                  <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-500" />
                  Desestimar Reporte
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>¿Desestimar reporte?</AlertDialogTitle>
                    <AlertDialogDescription>
                      La reseña es válida y no viola las políticas. El ticket se
                      marcará como resuelto.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <form action={handleRechazar}>
                      <button
                        type="submit"
                        className={cn(buttonVariants({ variant: "default" }))}
                      >
                        Confirmar
                      </button>
                    </form>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* Opción 2: Ocultar */}
              <AlertDialog>
                <AlertDialogTrigger
                  className={cn(
                    buttonVariants({ variant: "secondary" }),
                    "w-full justify-start",
                  )}
                >
                  <EyeOff className="w-4 h-4 mr-2 text-amber-500" />
                  Ocultar Reseña
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      ¿Ocultar Reseña del Marketplace?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      La reseña no se eliminará de la base de datos, pero dejará
                      de ser visible públicamente.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <form action={handleOcultar}>
                      <button
                        type="submit"
                        className={cn(buttonVariants({ variant: "default" }))}
                      >
                        Ocultar
                      </button>
                    </form>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* Opción 3: Eliminar */}
              <AlertDialog>
                <AlertDialogTrigger
                  className={cn(
                    buttonVariants({ variant: "destructive" }),
                    "w-full justify-start",
                  )}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar Permanente
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-destructive flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5" /> Peligro: Acción
                      irreversible
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      Estás a punto de eliminar esta reseña definitivamente de
                      la base de datos.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <form action={handleEliminar}>
                      <button
                        type="submit"
                        className={cn(
                          buttonVariants({ variant: "destructive" }),
                        )}
                      >
                        Eliminar
                      </button>
                    </form>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
