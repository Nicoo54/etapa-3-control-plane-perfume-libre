import { obtenerDetalleOrden } from "@/lib/api/ordenes";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Box,
  CreditCard,
  ImageIcon,
  Package,
  Store,
  Truck,
  User,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatearDinero, isAllowedImageUrl } from "@/lib/utils";
import {
  getBadgePropsEstadoEnvio,
  getBadgePropsEstadoPago,
} from "@/lib/order-utils";
import { OrdenAcciones } from "@/components/ordenes/OrdenAcciones";
import { idSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function DetalleOrdenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const orden = await obtenerDetalleOrden(id);

  if (!orden) notFound();

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Link
        href="/ordenes"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Volver a Órdenes
      </Link>

      <div className="p-6 bg-card border border-border rounded-xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Package className="w-6 h-6 text-primary" />
              Orden {orden.id}
            </h1>
            {(() => {
              const pagoBadge = getBadgePropsEstadoPago(orden.estadoPago);
              return (
                <Badge variant={pagoBadge.variant}>{pagoBadge.label}</Badge>
              );
            })()}
          </div>
          <p className="text-sm text-muted-foreground">
            Generada el{" "}
            {new Date(orden.fecha).toLocaleDateString("es-AR", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        <div className="shrink-0 bg-muted/50 p-1 rounded-md border border-border">
          <OrdenAcciones id={orden.id} showViewDetails={false} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" /> Despacho y Envío
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Estado:</span>
              {(() => {
                const envioBadge = getBadgePropsEstadoEnvio(orden.estadoEnvio);
                return (
                  <Badge
                    variant={envioBadge.variant}
                    className={envioBadge.className}
                  >
                    {envioBadge.label}
                  </Badge>
                );
              })()}
            </div>
            <Separator />
            <div className="flex justify-between">
              <span className="text-muted-foreground">Operador:</span>
              <span className="font-medium">
                {orden.envioInfo?.operador || "No asignado"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tracking ID:</span>
              <span className="font-mono bg-muted px-1.5 rounded">
                {orden.envioInfo?.trackingId || "N/A"}
              </span>
            </div>
            <div className="flex flex-col gap-1 pt-2">
              <span className="text-muted-foreground">Destino:</span>
              <span className="font-medium">
                {orden.envioInfo?.direccion || "Dirección no disponible"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-primary" /> Resumen Financiero
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between items-center bg-muted/30 p-3 rounded-lg border border-border/50 mb-2">
              <span className="text-muted-foreground font-medium">
                Total Facturado
              </span>
              <span className="text-xl font-bold text-emerald-600">
                {formatearDinero(orden.total)}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-muted-foreground flex items-center gap-1">
                <User className="w-3.5 h-3.5" /> Comprador:
              </span>
              <Link
                href={`/usuarios/${orden.compradorId}`}
                className="font-mono text-primary hover:underline"
              >
                {orden.compradorId}
              </Link>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-muted-foreground flex items-center gap-1">
                <Store className="w-3.5 h-3.5" /> Vendedor:
              </span>
              <Link
                href={`/usuarios/${orden.vendedorId}`}
                className="font-mono text-primary hover:underline"
              >
                {orden.vendedorId}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Card: Artículos de la Orden */}
      <Card className="shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 border-b border-border">
          <CardTitle className="text-base flex items-center gap-2">
            <Box className="w-4 h-4 text-primary" /> Artículos (
            {orden.items.length})
          </CardTitle>
          <CardDescription>
            Detalle de los perfumes incluidos en este paquete.
          </CardDescription>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Producto</TableHead>
              <TableHead className="text-center">Cant.</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orden.items.map((item) => (
              <TableRow key={item.productoId}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted flex items-center justify-center text-muted-foreground">
                      {isAllowedImageUrl(item.imagenUrl) ? (
                        <Image
                          src={item.imagenUrl}
                          alt={item.nombre}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-4 h-4 opacity-60" />
                      )}
                    </div>
                    <div>
                      <div className="font-medium text-foreground">
                        {item.nombre}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {item.productoId}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-center font-medium">
                  {item.cantidad}
                </TableCell>
                <TableCell className="text-right font-semibold text-foreground">
                  {formatearDinero(item.precio * item.cantidad)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
