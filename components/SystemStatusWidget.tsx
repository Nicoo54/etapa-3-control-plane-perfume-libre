import { Activity, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

export function SystemStatusWidget() {
  const servicios = [
    { nombre: "Buyer App", estado: "operativo", ping: "45ms" },
    { nombre: "Seller App", estado: "operativo", ping: "62ms" },
    { nombre: "Shipping API", estado: "degradado", ping: "320ms" },
    { nombre: "Payments Service", estado: "operativo", ping: "28ms" },
    { nombre: "Feedback & Reseñas", estado: "operativo", ping: "50ms" },
  ];

  return (
    <div className="p-6 bg-card border border-border rounded-xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">
            Estado de la Plataforma
          </h3>
        </div>
        <span className="text-xs text-muted-foreground">
          Último chequeo: Hace 1 min
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {servicios.map((srv) => (
          <div
            key={srv.nombre}
            className="p-3 bg-muted/30 border border-border/50 rounded-lg flex items-center justify-between"
          >
            <div className="flex items-center space-x-2.5">
              {srv.estado === "operativo" && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              )}
              {srv.estado === "degradado" && (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              )}
              {srv.estado === "caido" && (
                <XCircle className="w-4 h-4 text-red-500 shrink-0" />
              )}

              <div>
                <p className="text-xs font-medium text-foreground">
                  {srv.nombre}
                </p>
                <p className="text-[10px] text-muted-foreground capitalize">
                  {srv.estado}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground">
              {srv.ping}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
