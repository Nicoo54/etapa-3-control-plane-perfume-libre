"use server";

export interface ServicioStatus {
  nombre: string;
  estado: "operativo" | "degradado" | "caido";
  ping: string;
}

export interface MetricasDashboard {
  usuariosActivos: string;
  productosCatalogo: string;
  ordenesHoy: string;
  reportesPendientes: string;
}

/*
    Función para obtener el estado de los servicios.
    Si tarda mas de 5 segundos en responder, se considera "caido".
    Si tarda entre 3 y 5 segundos, se considera "degradado".
    Si responde en menos de 3 segundos, se considera "operativo".
*/
export async function obtenerEstadoServicios(): Promise<ServicioStatus[]> {
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    const endpoints = [
      { nombre: "Buyer App", url: `${process.env.BUYER_API_URL}/health` },
      { nombre: "Seller App", url: `${process.env.SELLER_API_URL}/health` },
      { nombre: "Shipping API", url: `${process.env.SHIPPING_API_URL}/health` },
      {
        nombre: "Payments Service",
        url: `${process.env.PAYMENTS_API_URL}/health`,
      },
      { nombre: "Feedback App", url: `${process.env.FEEDBACK_API_URL}/health` },
    ];

    const validaciones = endpoints.map(async (servicio) => {
      const start = performance.now();
      try {
        const res = await fetch(servicio.url, {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });

        const end = performance.now();
        const pingMs = Math.round(end - start);

        let estado: "operativo" | "degradado" | "caido" = "operativo";

        if (!res.ok) {
          estado = "caido";
        } else if (pingMs > 3000) {
          estado = "degradado";
        }

        return {
          nombre: servicio.nombre,
          estado,
          ping: `${pingMs}ms`,
        };
      } catch (error) {
        return {
          nombre: servicio.nombre,
          estado: "caido" as const,
          ping: "Timeout",
        };
      }
    });

    return await Promise.all(validaciones);
  }

  await new Promise((resolve) => setTimeout(resolve, 800));

  return [
    {
      nombre: "Buyer App",
      estado: "operativo",
      ping: `${Math.floor(Math.random() * 50) + 20}ms`,
    },
    {
      nombre: "Seller App",
      estado: "operativo",
      ping: `${Math.floor(Math.random() * 60) + 30}ms`,
    },
    {
      nombre: "Shipping API",
      estado: Math.random() > 0.85 ? "degradado" : "operativo",
      ping: `${Math.floor(Math.random() * 200) + 100}ms`,
    },
    {
      nombre: "Payments Service",
      estado: "operativo",
      ping: `${Math.floor(Math.random() * 40) + 15}ms`,
    },
    {
      nombre: "Feedback App",
      estado: "operativo",
      ping: `${Math.floor(Math.random() * 45) + 25}ms`,
    },
  ];
}

export async function obtenerMetricasGlobales(): Promise<MetricasDashboard> {
  const usarApiReal = process.env.USE_REAL_API === "true";

  if (usarApiReal) {
    try {
      const [resBuyer, resSeller, resFeedback] = await Promise.all([
        fetch(`${process.env.BUYER_API_URL}/api/admin/metricas`, {
          headers: {
            "x-api-key": process.env.BUYER_API_KEY || "",
          },
        }),
        fetch(`${process.env.SELLER_API_URL}/api/admin/metricas`, {
          headers: {
            "x-api-key": process.env.SELLER_API_KEY || "",
          },
          cache: "no-store",
        }),
        fetch(`${process.env.FEEDBACK_API_URL}/api/admin/metricas`, {
          headers: {
            "x-api-key": process.env.FEEDBACK_API_KEY || "",
          },
          cache: "no-store",
        }),
      ]);

      const dataBuyer = resBuyer.ok ? await resBuyer.json() : {};
      const dataSeller = resSeller.ok ? await resSeller.json() : {};
      const dataFeedback = resFeedback.ok ? await resFeedback.json() : {};

      const reportesPendientesNum = dataFeedback.reportesPendientes || 0;

      return {
        usuariosActivos: (dataBuyer.usuariosActivos || 0).toLocaleString(
          "es-AR",
        ),
        ordenesHoy: (dataBuyer.ordenesHoy || 0).toString(),
        productosCatalogo: (dataSeller.productosActivos || 0).toLocaleString(
          "es-AR",
        ),
        reportesPendientes: reportesPendientesNum.toString(),
      };
    } catch (error) {
      console.error("Fallo al obtener métricas reales, usando fallback", error);
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  return {
    usuariosActivos: "1.248",
    productosCatalogo: "342",
    ordenesHoy: "56",
    reportesPendientes: "3",
  };
}
