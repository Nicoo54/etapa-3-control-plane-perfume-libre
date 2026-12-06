"use client";

import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";
import { obtenerEstadoServicios } from "@/lib/actions/dashboard";
import type { ServicioStatus } from "@/lib/types/dashboard";

async function fetchServiciosSafe(): Promise<ServicioStatus[] | null> {
  try {
    return await obtenerEstadoServicios();
  } catch (error) {
    console.error("Error al obtener estado de servicios:", error);
    return null;
  }
}

export function SystemStatusWidget() {
  const [servicios, setServicios] = useState<ServicioStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(
    null,
  );

  const handleRefresh = async () => {
    setLoading(true);
    const data = await fetchServiciosSafe();
    if (data) {
      setServicios(data);
      setUltimaActualizacion(new Date());
    }
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;

    const syncStatus = () => {
      void fetchServiciosSafe().then((data) => {
        if (cancelled) return;
        if (data) {
          setServicios(data);
          setUltimaActualizacion(new Date());
        }
        setLoading(false);
      });
    };

    syncStatus();
    const interval = setInterval(syncStatus, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="p-6 bg-card border border-border rounded-xl shadow-sm space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">
            Estado de la Plataforma
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden sm:inline-block">
            Último ping:{" "}
            {ultimaActualizacion
              ? ultimaActualizacion.toLocaleTimeString("es-AR")
              : "--:--:--"}
          </span>
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {loading && servicios.length === 0
          ? [...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-16 bg-muted/50 rounded-lg animate-pulse"
              ></div>
            ))
          : servicios.map((srv) => (
              <div
                key={srv.nombre}
                className={`p-3 border rounded-lg flex items-center justify-between transition-colors ${
                  srv.estado === "degradado"
                    ? "bg-amber-500/5 border-amber-500/20"
                    : srv.estado === "caido"
                      ? "bg-red-500/5 border-red-500/20"
                      : "bg-muted/20 border-border/50 hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center space-x-3">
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
                    <p className="text-xs font-semibold text-foreground">
                      {srv.nombre}
                    </p>
                    <p className="text-[10px] text-muted-foreground capitalize">
                      {srv.estado}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono ${parseInt(srv.ping) > 200 ? "text-amber-500" : "text-muted-foreground"}`}
                >
                  {srv.ping}
                </span>
              </div>
            ))}
      </div>
    </div>
  );
}
