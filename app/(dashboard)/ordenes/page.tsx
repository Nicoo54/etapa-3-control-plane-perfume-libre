import { obtenerOrdenes } from "@/lib/api/ordenes";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { FiltrosOrdenes } from "@/components/ordenes/FiltrosOrdenes";
import { OrdenAcciones } from "@/components/ordenes/OrdenAcciones";
import { buildPageQueryHref, formatearDinero } from "@/lib/utils";
import {
  getBadgePropsEstadoEnvio,
  getBadgePropsEstadoPago,
} from "@/lib/order-utils";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  estadoEnvioFiltroSchema,
  estadoPagoFiltroSchema,
  pageSchema,
  searchQuerySchema,
} from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function OrdenesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    pago?: string;
    envio?: string;
    page?: string;
  }>;
}) {
  const resolvedParams = await searchParams;

  const query = searchQuerySchema.parse(resolvedParams?.q);
  const estadoPago = estadoPagoFiltroSchema.parse(resolvedParams?.pago);
  const estadoEnvio = estadoEnvioFiltroSchema.parse(resolvedParams?.envio);
  const currentPage = pageSchema.parse(resolvedParams?.page);
  const ITEMS_PER_PAGE = 8;

  const { ordenes, totalPages, totalCount } = await obtenerOrdenes({
    page: currentPage,
    limit: ITEMS_PER_PAGE,
    q: query,
    estadoPago,
    estadoEnvio,
  });

  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Registro de Órdenes
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Auditoría y resolución de conflictos transaccionales.
          </p>
        </div>
        <FiltrosOrdenes />
      </div>

      <div className="border border-border/60 rounded-sm bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow>
              <TableHead>ID Orden</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Comprador / Vendedor</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Pago</TableHead>
              <TableHead>Envío</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ordenes.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center h-24 text-muted-foreground"
                >
                  No se encontraron órdenes con esos filtros.
                </TableCell>
              </TableRow>
            ) : (
              ordenes.map((orden) => (
                <TableRow
                  key={orden.id}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="font-mono text-xs">
                    {orden.id}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(orden.fecha).toLocaleDateString("es-AR")}
                  </TableCell>
                  <TableCell className="text-xs">
                    <span
                      className="block truncate w-24 text-muted-foreground"
                      title={orden.compradorId}
                    >
                      C: {orden.compradorId}
                    </span>
                    <span
                      className="block truncate w-24"
                      title={orden.vendedorId}
                    >
                      V: {orden.vendedorId}
                    </span>
                  </TableCell>
                  <TableCell className="font-semibold text-foreground">
                    {formatearDinero(orden.total)}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const pagoBadge = getBadgePropsEstadoPago(
                        orden.estadoPago,
                      );
                      return (
                        <Badge variant={pagoBadge.variant}>
                          {pagoBadge.label}
                        </Badge>
                      );
                    })()}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const envioBadge = getBadgePropsEstadoEnvio(
                        orden.estadoEnvio,
                      );
                      return (
                        <Badge
                          variant={envioBadge.variant}
                          className={envioBadge.className}
                        >
                          {envioBadge.label}
                        </Badge>
                      );
                    })()}
                  </TableCell>
                  <TableCell className="text-right">
                    <OrdenAcciones id={orden.id} />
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
            Mostrando {ordenes.length > 0 ? offset + 1 : 0} a{" "}
            {Math.min(offset + ITEMS_PER_PAGE, totalCount)} de {totalCount}{" "}
            órdenes
          </p>
          <div className="flex gap-2">
            <Link
              href={buildPageQueryHref({
                q: query,
                pago: estadoPago,
                envio: estadoEnvio,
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
                pago: estadoPago,
                envio: estadoEnvio,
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
