"use client";

import { useEffect, useState } from "react";
import { claveDiaCdmx } from "@/lib/fechas";

// Cuenta regresiva contra `fechaEvento` (HU-31 punto 2, escenarios 3 y 5). Al llegar a cero, y
// durante el resto de ese día (CDMX), muestra "¡Hoy es el gran día!"; después, "¡Gracias por
// acompañarnos!". El tiempo se calcula en el navegador después de montar (sin desfase de
// hidratación).

type Estado =
  | { tipo: "cargando" }
  | { tipo: "faltan"; dias: number; horas: number; minutos: number; segundos: number }
  | { tipo: "hoy" }
  | { tipo: "despues" };

function calcular(evento: Date, ahora: Date): Estado {
  const restante = evento.getTime() - ahora.getTime();
  if (restante > 0) {
    const segundosTotales = Math.floor(restante / 1000);
    return {
      tipo: "faltan",
      dias: Math.floor(segundosTotales / 86_400),
      horas: Math.floor((segundosTotales % 86_400) / 3600),
      minutos: Math.floor((segundosTotales % 3600) / 60),
      segundos: segundosTotales % 60,
    };
  }
  return claveDiaCdmx(ahora) === claveDiaCdmx(evento) ? { tipo: "hoy" } : { tipo: "despues" };
}

export function CuentaRegresiva({ fechaEventoIso }: { fechaEventoIso: string }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });

  useEffect(() => {
    const evento = new Date(fechaEventoIso);
    const actualizar = () => setEstado(calcular(evento, new Date()));
    actualizar();
    const temporizador = window.setInterval(actualizar, 1000);
    return () => window.clearInterval(temporizador);
  }, [fechaEventoIso]);

  if (estado.tipo === "hoy" || estado.tipo === "despues") {
    return (
      <p className="titulo-invitacion text-3xl text-[var(--color-principal)] md:text-4xl" role="status">
        {estado.tipo === "hoy" ? "¡Hoy es el gran día!" : "¡Gracias por acompañarnos!"}
      </p>
    );
  }

  const unidades =
    estado.tipo === "faltan"
      ? [
          { valor: estado.dias, texto: estado.dias === 1 ? "día" : "días" },
          { valor: estado.horas, texto: estado.horas === 1 ? "hora" : "horas" },
          { valor: estado.minutos, texto: "min" },
          { valor: estado.segundos, texto: "seg" },
        ]
      : ["días", "horas", "min", "seg"].map((texto) => ({ valor: null, texto }));

  return (
    <div className="grid w-full max-w-md grid-cols-4 gap-2" aria-live="off">
      {unidades.map((unidad) => (
        <div key={unidad.texto} className="flex flex-col items-center rounded-xl bg-[var(--color-secundario)] px-1 py-3">
          <span className="text-3xl font-semibold tabular-nums text-[var(--color-principal)] md:text-4xl">
            {unidad.valor === null ? "–" : String(unidad.valor).padStart(2, "0")}
          </span>
          <span className="text-xs uppercase tracking-wide text-neutral-700">{unidad.texto}</span>
        </div>
      ))}
    </div>
  );
}
