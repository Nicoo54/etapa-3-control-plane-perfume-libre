import { obtenerProductos } from "@/lib/api/productos";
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
import { FiltrosProductos } from "@/components/productos/FiltrosProductos";
import { ProductoAcciones } from "@/components/productos/ProductoAcciones";
import {
  buildPageQueryHref,
  formatearDinero,
  isAllowedImageUrl,
} from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  PackageSearch,
  Star,
} from "lucide-react";

import {
  estadoProductoFiltroSchema,
  pageSchema,
  searchQuerySchema,
} from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function ProductosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string; page?: string }>;
}) {
  const resolvedParams = await searchParams;
  const query = searchQuerySchema.parse(resolvedParams?.q);
  const estado = estadoProductoFiltroSchema.parse(resolvedParams?.estado);
  const currentPage = pageSchema.parse(resolvedParams?.page);
  const ITEMS_PER_PAGE = 8;

  const { productos, totalPages, totalCount } = await obtenerProductos({
    page: currentPage,
    limit: ITEMS_PER_PAGE,
    q: query,
    estado,
  });

  const offset = (currentPage - 1) * ITEMS_PER_PAGE;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Catálogo Global</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Control de publicaciones e inventario de vendedores.
          </p>
        </div>
        <FiltrosProductos />
      </div>

      <div className="border border-border/60 rounded-sm bg-card shadow-xs overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow>
              <TableHead>Producto</TableHead>
              <TableHead>Vendedor</TableHead>
              <TableHead>Precio</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {productos.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center h-32 text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center">
                    <PackageSearch className="w-8 h-8 mb-2 opacity-50" />
                    No se encontraron productos con los filtros actuales.
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              productos.map((prod) => (
                <TableRow
                  key={prod.id}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted flex items-center justify-center text-muted-foreground">
                        {isAllowedImageUrl(prod.imagenUrl) ? (
                          <Image
                            src={prod.imagenUrl}
                            alt={prod.titulo}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4 opacity-60" />
                        )}
                      </div>
                      <div>
                        <div className="font-semibold text-foreground">
                          {prod.titulo}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono flex items-center gap-2">
                          <span>
                            {prod.marca} • {prod.id}
                          </span>
                          {prod.calificacionProducto !== undefined && (
                            <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400 font-sans font-medium">
                              <Star className="w-3 h-3 fill-amber-500" />
                              {prod.calificacionProducto.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="font-medium flex items-center gap-1.5">
                      <span>{prod.vendedorNombre}</span>
                      {prod.calificacionVendedor !== undefined && (
                        <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
                          <Star className="w-3 h-3 fill-amber-500" />
                          {prod.calificacionVendedor.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <div
                      className="text-muted-foreground truncate w-24"
                      title={prod.vendedorId}
                    >
                      {prod.vendedorId}
                    </div>
                  </TableCell>
                  <TableCell className="font-semibold text-foreground">
                    {formatearDinero(prod.precio)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        prod.stock === 0 ? "text-destructive font-bold" : ""
                      }
                    >
                      {prod.stock} u.
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        prod.estado === "activo"
                          ? "outline"
                          : prod.estado === "pausado"
                            ? "secondary"
                            : "destructive"
                      }
                      className={
                        prod.estado === "activo"
                          ? "bg-emerald-500/10 text-emerald-800 border-emerald-500/20 dark:text-emerald-300"
                          : ""
                      }
                    >
                      {prod.estado}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <ProductoAcciones id={prod.id} estado={prod.estado} />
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
            Mostrando {productos.length > 0 ? offset + 1 : 0} a{" "}
            {Math.min(offset + ITEMS_PER_PAGE, totalCount)} de {totalCount}{" "}
            productos
          </p>
          <div className="flex gap-2">
            <Link
              href={buildPageQueryHref({
                q: query,
                estado,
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
                estado,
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
