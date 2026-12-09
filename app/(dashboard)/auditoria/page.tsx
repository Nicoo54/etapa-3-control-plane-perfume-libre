import { obtenerAuditLogs } from "@/lib/audit/logger";
import { FiltrosAuditoria } from "@/components/auditoria/FiltrosAuditoria";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { buildPageQueryHref } from "@/lib/utils";
import { pageSchema, searchQuerySchema } from "@/lib/validation/schemas";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AuditoriaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const query = searchQuerySchema.parse(resolvedParams?.q);
  const targetType = resolvedParams?.tipo || "todos";
  const currentPage = pageSchema.parse(resolvedParams?.page);
  const ITEMS_PER_PAGE = 15;

  const { logs, totalCount, totalPages, dbConfigured } = await obtenerAuditLogs(
    {
      page: currentPage,
      limit: ITEMS_PER_PAGE,
      q: query,
      targetType,
    },
  );

  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-border/60 pb-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            Registro de Auditoría
          </h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            Historial persistente de acciones administrativas ejecutadas en el
            Control Plane.
          </p>
        </div>
        <FiltrosAuditoria />
      </div>

      {!dbConfigured && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="p-4 flex items-start gap-3 text-sm">
            <Database className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-foreground">
                Base de datos PostgreSQL (Neon) pendiente de conexión
              </p>
              <p className="text-muted-foreground text-xs">
                Configurá <code className="font-mono">DATABASE_URL</code> en{" "}
                <code className="font-mono">.env</code> / Vercel y ejecutá{" "}
                <code className="font-mono">pnpm exec prisma db push</code> para
                persistir y visualizar los eventos en esta tabla.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="border border-border/60 rounded-sm bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Entidad</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Detalle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center h-32 text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center">
                    <ClipboardList className="w-8 h-8 mb-2 opacity-50" />
                    No hay eventos registrados con los filtros actuales.
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow
                  key={log.id}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString("es-AR")}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {log.actorUserId}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-xs">
                      {log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    <span className="font-semibold mr-1">{log.targetType}</span>
                    <span className="font-mono text-muted-foreground">
                      {log.targetId}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        log.status === "SUCCESS" ? "outline" : "destructive"
                      }
                      className={
                        log.status === "SUCCESS"
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : ""
                      }
                    >
                      {log.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-64 truncate">
                    {log.errorMsg ||
                      (log.metadata ? JSON.stringify(log.metadata) : "—")}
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
            Mostrando {logs.length > 0 ? offset + 1 : 0} a{" "}
            {Math.min(offset + ITEMS_PER_PAGE, totalCount)} de {totalCount}{" "}
            eventos
          </p>
          <div className="flex gap-2">
            <Link
              href={buildPageQueryHref({
                q: query,
                tipo: targetType,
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
                tipo: targetType,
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
