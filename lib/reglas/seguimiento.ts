// Reglas puras del resumen (HU-20) y del seguimiento (HU-24). data-model.md → "Grupos del resumen"
// y "Estado de confirmación del invitado": sin Confirmacion → PENDIENTE; asiste → ASISTE (n);
// no asiste → NO_ASISTE.

export type DatosSeguimiento = {
  pases: number;
  enviado: boolean;
  vistasTotales: number;
  confirmacion: { asiste: boolean; pasesConfirmados: number } | null;
};

export type EstadoConfirmacion = "PENDIENTE" | "ASISTE" | "NO_ASISTE";

export function estadoConfirmacion(invitado: Pick<DatosSeguimiento, "confirmacion">): EstadoConfirmacion {
  if (!invitado.confirmacion) return "PENDIENTE";
  return invitado.confirmacion.asiste ? "ASISTE" : "NO_ASISTE";
}

/** "Pendiente" / "Asiste (3)" / "No asiste" (también en la exportación, contracts/excel.md). */
export function textoConfirmacion(invitado: Pick<DatosSeguimiento, "confirmacion">): string {
  const estado = estadoConfirmacion(invitado);
  if (estado === "PENDIENTE") return "Pendiente";
  if (estado === "NO_ASISTE") return "No asiste";
  return `Asiste (${invitado.confirmacion!.pasesConfirmados})`;
}

export type Grupo = { invitados: number; pases: number };

/**
 * Confirmados: Σ pases CONFIRMADOS; Rechazados y Pendientes: Σ pases ASIGNADOS (HU-20).
 */
export function calcularGrupos(invitados: DatosSeguimiento[]): Record<"confirmados" | "rechazados" | "pendientes", Grupo> {
  const grupos = {
    confirmados: { invitados: 0, pases: 0 },
    rechazados: { invitados: 0, pases: 0 },
    pendientes: { invitados: 0, pases: 0 },
  };
  for (const invitado of invitados) {
    const estado = estadoConfirmacion(invitado);
    const grupo = estado === "ASISTE" ? grupos.confirmados : estado === "NO_ASISTE" ? grupos.rechazados : grupos.pendientes;
    grupo.invitados += 1;
    grupo.pases += estado === "ASISTE" ? invitado.confirmacion!.pasesConfirmados : invitado.pases;
  }
  return grupos;
}

// ─── Filtros de la lista de seguimiento (HU-24) ─────────────────────────────

export const FILTROS = ["pendientes", "confirmados", "rechazados", "no-enviados", "vistos-sin-confirmar"] as const;
export type Filtro = (typeof FILTROS)[number];

export const ETIQUETA_FILTRO: Record<Filtro, string> = {
  pendientes: "Pendientes",
  confirmados: "Confirmados",
  rechazados: "Rechazados",
  "no-enviados": "No enviados",
  "vistos-sin-confirmar": "Vistos sin confirmar",
};

/** Valor del parámetro `?filtro=`; cualquier otro valor equivale a "todos". */
export function leerFiltro(valor: unknown): Filtro | null {
  return typeof valor === "string" && (FILTROS as readonly string[]).includes(valor) ? (valor as Filtro) : null;
}

export function cumpleFiltro(invitado: DatosSeguimiento, filtro: Filtro | null): boolean {
  const estado = estadoConfirmacion(invitado);
  switch (filtro) {
    case null:
      return true;
    case "pendientes":
      return estado === "PENDIENTE";
    case "confirmados":
      return estado === "ASISTE";
    case "rechazados":
      return estado === "NO_ASISTE";
    case "no-enviados":
      return !invitado.enviado;
    case "vistos-sin-confirmar":
      return invitado.vistasTotales > 0 && estado === "PENDIENTE";
  }
}
