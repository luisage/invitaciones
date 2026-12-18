// Límite de pases por invitación (RN-12, research R22). Función pura: el servidor la aplica dentro
// de una transacción que bloquea la invitación (`SELECT … FOR UPDATE`) antes de sumar los pases.
// data-model.md → Invitado.pases.

export const MAX_PASES_INVITACION = 300;

export type EntradaLimitePases = {
  /** Σ Invitado.pases actual de la invitación. */
  actual: number;
  /** Pases que se agregan: los del invitado (crear/editar) o Σ de todas las filas válidas (importar). */
  nuevos: number;
  /** Al editar: pases que el invitado tenía antes (se descuentan de `actual`). */
  anteriores?: number;
  operacion?: "invitado" | "importacion";
};

export type ResultadoLimitePases =
  | { ok: true }
  | { ok: false; disponibles: number }
  | { ok: false; sobran: number };

export function validarLimitePases({
  actual,
  nuevos,
  anteriores = 0,
  operacion = "invitado",
}: EntradaLimitePases): ResultadoLimitePases {
  const base = actual - anteriores;
  if (base + nuevos <= MAX_PASES_INVITACION) return { ok: true };
  if (operacion === "importacion") return { ok: false, sobran: base + nuevos - MAX_PASES_INVITACION };
  return { ok: false, disponibles: Math.max(0, MAX_PASES_INVITACION - base) };
}

/** Mensaje de crear/editar invitado (contracts/acciones.md → guardarInvitado). */
export function mensajeDisponibles(disponibles: number): string {
  const cuantos = disponibles === 1 ? "queda 1 pase disponible" : `quedan ${disponibles} pases disponibles`;
  return `Solo ${cuantos} (máximo ${MAX_PASES_INVITACION} por invitación).`;
}
