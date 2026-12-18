import { finDelDiaCdmx } from "@/lib/fechas";

// Reglas puras de la confirmación (HU-32, RN-05, RN-06). data-model.md → Confirmacion.asiste,
// Confirmacion.pasesConfirmados, Invitacion.fechaLimiteConfirmacion.

export type MotivoCierre = "INACTIVA" | "SIN_SECCION" | "CERRADA";

/** Último instante para confirmar: 23:59:59.999 h CDMX del día límite (research R23). */
export function cierreConfirmaciones(fechaLimiteConfirmacion: Date): Date {
  return finDelDiaCdmx(fechaLimiteConfirmacion);
}

/** Respuesta y comentario solo se escriben con la invitación activa, la sección activa y antes del cierre. */
export function puedeConfirmar(
  invitacion: { activa: boolean; secConfirmacion: boolean; fechaLimiteConfirmacion: Date },
  ahora: Date = new Date(),
): { ok: true } | { ok: false; motivo: MotivoCierre } {
  if (!invitacion.activa) return { ok: false, motivo: "INACTIVA" };
  if (!invitacion.secConfirmacion) return { ok: false, motivo: "SIN_SECCION" };
  if (ahora.getTime() > cierreConfirmaciones(invitacion.fechaLimiteConfirmacion).getTime()) {
    return { ok: false, motivo: "CERRADA" };
  }
  return { ok: true };
}

export const MENSAJE_CIERRE: Record<MotivoCierre, string> = {
  INACTIVA: "Esta invitación ya no está disponible.",
  SIN_SECCION: "Esta invitación no recibe confirmaciones.",
  CERRADA: "La fecha límite para confirmar ya pasó; ya no es posible cambiar tu respuesta.",
};

/** RN-05: si asiste, de 1 a los pases asignados; si no asiste, 0. */
export function validarPasesConfirmados(
  { asiste, pases }: { asiste: boolean; pases: number | null | undefined },
  asignados: number,
): { ok: true; pasesConfirmados: number } | { ok: false; error: string } {
  if (!asiste) return { ok: true, pasesConfirmados: 0 };
  if (pases == null || !Number.isInteger(pases) || pases < 1 || pases > asignados) {
    const rango = asignados === 1 ? "solo puedes confirmar 1" : `elige de 1 a ${asignados}`;
    return { ok: false, error: `Tienes ${asignados} ${asignados === 1 ? "pase reservado" : "pases reservados"}; ${rango}.` };
  }
  return { ok: true, pasesConfirmados: pases };
}
