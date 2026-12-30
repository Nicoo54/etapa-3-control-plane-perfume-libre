import { obtenerDetalleProducto } from "@/lib/api/productos";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  ArrowLeft,
  Store,
  Tag,
  ImageIcon,
  Star,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatearDinero, isAllowedImageUrl } from "@/lib/utils";
import { ProductoAcciones } from "@/components/productos/ProductoAcciones";
import { idSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function DetalleProductoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const prod = await obtenerDetalleProducto(id);

  if (!prod) notFound();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Link
        href="/productos"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Volver al Catálogo
      </Link>

      {/* Header */}
      <div className="p-6 bg-card border border-border rounded-xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-1">
            <h1 className="text-2xl font-bold text-foreground">
              {prod.titulo}
            </h1>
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
          </div>
          <p className="text-sm text-muted-foreground font-mono">
            ID: {prod.id}
          </p>
        </div>

        <div className="shrink-0 bg-muted/50 p-1 rounded-md border border-border">
          <ProductoAcciones
            id={prod.id}
            estado={prod.estado}
            showViewDetails={false}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Imagen Gigante */}
        <div className="md:col-span-1 relative border border-border rounded-xl overflow-hidden bg-muted flex items-center justify-center min-h-75">
          {isAllowedImageUrl(prod.imagenUrl) ? (
            <Image
              src={prod.imagenUrl}
              alt={prod.titulo}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover"
            />
          ) : (
            <div className="text-center text-muted-foreground opacity-60">
              <ImageIcon className="w-16 h-16 mb-2 mx-auto" />
              <p className="text-sm">Sin imagen provista</p>
            </div>
          )}
        </div>

        {/* Ficha Técnica */}
        <div className="md:col-span-2 space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary" /> Detalles Comerciales
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-muted/30 border border-border/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Marca</p>
                <p className="font-semibold">{prod.marca}</p>
              </div>
              <div className="p-3 bg-muted/30 border border-border/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">
                  Precio Unitario
                </p>
                <p className="font-semibold text-emerald-600 text-lg">
                  {formatearDinero(prod.precio)}
                </p>
              </div>
              <div className="p-3 bg-muted/30 border border-border/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">
                  Stock Disponible
                </p>
                <p
                  className={`font-semibold ${prod.stock === 0 ? "text-destructive" : ""}`}
                >
                  {prod.stock} unidades
                </p>
              </div>
              <div className="p-3 bg-muted/30 border border-border/50 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">
                  Calificación del Producto
                </p>
                <p className="font-semibold flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  {prod.calificacionProducto !== undefined
                    ? `${prod.calificacionProducto.toFixed(1)} / 5`
                    : "Sin calificaciones"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Store className="w-4 h-4 text-primary" /> Información del
                Vendedor
              </CardTitle>
              <CardDescription>
                Responsable de la publicación y despacho.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-3 bg-muted/30 border border-border/50 rounded-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold">{prod.vendedorNombre}</p>
                    {prod.calificacionVendedor !== undefined && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-500" />
                        {prod.calificacionVendedor.toFixed(1)} / 5
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground font-mono">
                    {prod.vendedorId}
                  </p>
                </div>
                <Link
                  href={`/usuarios/${prod.vendedorId}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Ver Vendedor
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
