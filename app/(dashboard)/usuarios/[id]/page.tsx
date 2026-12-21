import { obtenerDetalleUsuario } from "@/lib/api/usuarios";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Mail,
  Shield,
  ShoppingBag,
  Store,
  Star,
  MapPin,
  Package,
  AlertTriangle,
  MessageSquareWarning,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { UsuarioAcciones } from "@/components/usuarios/UsuarioAcciones";
import { idSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export default async function DetalleUsuarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const usuario = await obtenerDetalleUsuario(id);

  if (!usuario) notFound();

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl mx-auto">
      <Link
        href="/usuarios"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Volver a Usuarios
      </Link>

      <div className="p-6 bg-card border border-border rounded-xl shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 rounded-full bg-primary/10 text-primary font-bold text-2xl flex items-center justify-center border border-primary/20 shrink-0">
            {usuario.nombre.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center space-x-3 mb-1">
              <h1 className="text-2xl font-bold text-foreground">
                {usuario.nombre}
              </h1>
              <Badge
                variant={usuario.rol === "Admin" ? "default" : "secondary"}
              >
                {usuario.rol === "Admin" && <Shield className="w-3 h-3 mr-1" />}
                {usuario.rol}
              </Badge>
              <Badge
                variant={
                  usuario.estado === "Activo" ? "outline" : "destructive"
                }
              >
                {usuario.estado}
              </Badge>
            </div>
            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" /> {usuario.email}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />{" "}
                {new Date(usuario.fechaRegistro).toLocaleDateString("es-AR")}
              </span>
              <span>
                ID:{" "}
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                  {usuario.id}
                </code>
              </span>
            </div>
          </div>
        </div>
        <div className="shrink-0">
          <UsuarioAcciones
            user={{ id: usuario.id, rol: usuario.rol, estado: usuario.estado }}
            showViewDetails={false}
          />
        </div>
      </div>

      {/* MÉTRICAS VENDEDOR */}
      {usuario.sellerInfo && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Store className="w-5 h-5 text-primary" /> Métricas de Vendedor
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href={`/productos?q=${usuario.id}`} className="block group">
              <Card className="bg-card shadow-sm hover:border-primary/50 transition-colors h-full">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Package className="w-3.5 h-3.5" /> Productos Activos
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground/70 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {usuario.sellerInfo.productosActivos}
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href={`/ordenes?q=${usuario.id}`} className="block group">
              <Card className="bg-card shadow-sm hover:border-primary/50 transition-colors h-full">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5" /> Ventas Totales
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground/70 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {usuario.sellerInfo.ventasTotales}
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Card className="bg-card shadow-sm h-full">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500" /> Calificación
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {usuario.sellerInfo.calificacion}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    / 5
                  </span>
                </p>
              </CardContent>
            </Card>

            <Link href={`/moderacion?q=${usuario.id}`} className="block group">
              <Card
                className={`shadow-sm hover:border-destructive/50 transition-colors h-full ${usuario.sellerInfo.reportesRecibidos > 0 ? "border-destructive/30 bg-destructive/5" : "bg-card"}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p
                      className={`text-xs flex items-center gap-1 ${usuario.sellerInfo.reportesRecibidos > 0 ? "text-destructive font-semibold" : "text-muted-foreground"}`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" /> Reportes Recibidos
                    </p>
                    <ArrowUpRight
                      className={`w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 ${usuario.sellerInfo.reportesRecibidos > 0 ? "text-destructive/70 group-hover:text-destructive" : "text-muted-foreground/70 group-hover:text-destructive"}`}
                    />
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {usuario.sellerInfo.reportesRecibidos}
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      )}

      {/* MÉTRICAS COMPRADOR */}
      {usuario.buyerInfo && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 mt-8">
            <ShoppingBag className="w-5 h-5 text-primary" /> Historial de
            Comprador
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href={`/ordenes?q=${usuario.id}`} className="block group">
              <Card className="bg-card shadow-sm hover:border-primary/50 transition-colors h-full">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <ShoppingBag className="w-3.5 h-3.5" /> Compras Totales
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground/70 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {usuario.buyerInfo.comprasTotales}
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Card className="bg-card shadow-sm h-full">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Direcciones
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {usuario.buyerInfo.direcciones}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-card shadow-sm h-full">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500" /> Promedio Dado
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {usuario.buyerInfo.calificacionPromedio}
                </p>
                <p className="text-xs text-muted-foreground">
                  En {usuario.buyerInfo.calificacionesEnviadas} reseñas
                </p>
              </CardContent>
            </Card>

            <Link href={`/moderacion?q=${usuario.id}`} className="block group">
              <Card className="bg-card shadow-sm hover:border-primary/50 transition-colors h-full">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MessageSquareWarning className="w-3.5 h-3.5" /> Reportes
                      Enviados
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground/70 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {usuario.buyerInfo.reportesEnviados}
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
