import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { obtenerReportesPendientes } from "@/lib/api/moderacion";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FiltrosModeracion } from "@/components/moderacion/FiltrosModeracion";
import {
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  MessageSquareWarning,
} from "lucide-react";

import { buildPageQueryHref } from "@/lib/utils";
import {
  motivoReporteFiltroSchema,
  pageSchema,
  searchQuerySchema,
} from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function ModeracionPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; motivo?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const query = searchQuerySchema.parse(resolvedParams?.q);
  const motivo = motivoReporteFiltroSchema.parse(resolvedParams?.motivo);
  const currentPage = pageSchema.parse(resolvedParams?.page);
  const ITEMS_PER_PAGE = 8;

  const { reportes, totalPages, totalCount } = await obtenerReportesPendientes({
    page: currentPage,
    limit: ITEMS_PER_PAGE,
    q: query,
    motivo,
  });

  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  const motivosBadge: Record<string, string> = {
    INAPROPIADO: "bg-orange-500/10 text-orange-800 border-orange-500/20 dark:text-orange-300",
    LENGUAJE_OFENSIVO: "bg-red-500/10 text-red-800 border-red-500/20 dark:text-red-300",
    SPAM: "bg-blue-500/10 text-blue-800 border-blue-500/20 dark:text-blue-300",
    FALSO_NO_APLICA: "bg-slate-500/10 text-slate-700 border-slate-500/20 dark:text-slate-300",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            Centro de Moderación
            {totalCount > 0 && (
              <Badge
                variant="destructive"
                className="rounded-sm px-2 py-0.5 text-xs tabular-nums"
              >
                {totalCount} Pendientes
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Revisión de reportes, spam y contenido ofensivo.
          </p>
        </div>
        <FiltrosModeracion />
      </div>

      <div className="border border-border/60 rounded-sm bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow>
              <TableHead className="w-30">Fecha</TableHead>
              <TableHead>Ticket / Reseña</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead className="text-right">Acción</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reportes.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center h-32 text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center">
                    <CheckCircle className="w-8 h-8 mb-2 text-emerald-500 opacity-80" />{" "}
                    ¡Todo limpio! No hay reportes pendientes de revisión.
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              reportes.map((r) => (
                <TableRow
                  key={r.idReporte}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(r.fechaReporte).toLocaleDateString("es-AR")}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-start gap-2">
                      <MessageSquareWarning className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                      <div>
                        <p className="font-medium text-sm line-clamp-1">
                          &ldquo;{r.resenaComentario}&rdquo;
                        </p>
                        <p className="text-xs text-muted-foreground font-mono mt-0.5">
                          Autor: {r.compradorReportanteId} | Ticket:{" "}
                          {r.idReporte}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={motivosBadge[r.motivo] || ""}
                    >
                      {r.motivo.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/moderacion/${r.idReporte}`}
                      className={buttonVariants({
                        variant: "default",
                        size: "sm",
                      })}
                    >
                      Revisar
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-sm text-muted-foreground">
            Mostrando {offset + 1} a{" "}
            {Math.min(offset + ITEMS_PER_PAGE, totalCount)} de {totalCount}{" "}
            reportes
          </p>
          <div className="flex gap-2">
            <Link
              href={buildPageQueryHref({
                q: query,
                motivo,
                page: currentPage - 1,
              })}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className:
                  currentPage <= 1 ? "pointer-events-none opacity-50" : "",
              })}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Anterior
            </Link>
            <Link
              href={buildPageQueryHref({
                q: query,
                motivo,
                page: currentPage + 1,
              })}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className:
                  currentPage >= totalPages
                    ? "pointer-events-none opacity-50"
                    : "",
              })}
            >
              Siguiente <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
