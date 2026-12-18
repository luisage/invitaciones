import {
  claveDiaCdmx,
  diaCdmxAUtc,
  fechaDesactivacionAutomatica,
  formatearDia,
  formatearFechaLarga,
  hoyCdmx,
  mananaCdmx,
  sumarDias,
  type ClaveDia,
} from "@/lib/fechas";
import type { ErroresPorCampo } from "@/lib/resultado";

// Reglas de fechas de la invitación (HU-11, RN-04, RN-15, research R24). Función pura: "ahora"
// se inyecta. data-model.md → Invitacion.fechaEvento, Invitacion.fechaLimiteConfirmacion,
// Invitacion.ceremoniaFechaHora, MomentoItinerario.fechaHora, MomentoItinerario.ordenCaptura.

export type FechasInvitacion = {
  /** Fecha y hora de la fiesta (instante UTC). */
  fechaEvento: Date;
  /** Día límite de confirmación en CDMX (`YYYY-MM-DD`). */
  fechaLimiteConfirmacion: ClaveDia;
  ceremoniaFechaHora: Date | null;
  itinerario: { nombre: string; fechaHora: Date }[];
};

export type FechasGuardadas = Pick<FechasInvitacion, "fechaEvento" | "fechaLimiteConfirmacion">;

function agregar(errores: ErroresPorCampo, campo: string, mensaje: string) {
  (errores[campo] ??= []).push(mensaje);
}

/**
 * Valida las fechas al guardar. `guardado` es null al crear.
 * - Siempre: día(límite) < día(evento); ceremonia e itinerario ≤ desactivación automática.
 * - Solo al crear o si cambió la fecha límite o `fechaEvento`: límite ≥ hoy; evento ≥ mañana.
 * Devuelve errores por campo (vacío = válido).
 */
export function validarFechasInvitacion(
  nuevo: FechasInvitacion,
  guardado: FechasGuardadas | null,
  ahora: Date = new Date(),
): ErroresPorCampo {
  const errores: ErroresPorCampo = {};
  const diaEvento = claveDiaCdmx(nuevo.fechaEvento);
  const limite = nuevo.fechaLimiteConfirmacion;

  if (limite >= diaEvento) {
    const diaPrevio = formatearDia(diaCdmxAUtc(sumarDias(diaEvento, -1)));
    agregar(
      errores,
      "fechaLimiteConfirmacion",
      `La fecha límite debe ser anterior al día del evento (como máximo el ${diaPrevio}).`,
    );
  }

  const cambiaronFechas =
    guardado === null ||
    guardado.fechaEvento.getTime() !== nuevo.fechaEvento.getTime() ||
    guardado.fechaLimiteConfirmacion !== limite;

  if (cambiaronFechas) {
    if (limite < hoyCdmx(ahora)) {
      agregar(errores, "fechaLimiteConfirmacion", "La fecha límite no puede estar en el pasado.");
    }
    if (diaEvento < mananaCdmx(ahora)) {
      agregar(errores, "fechaEvento", "El evento debe ser a partir de mañana.");
    }
  }

  const desactivacion = fechaDesactivacionAutomatica(nuevo.fechaEvento);
  const mensajeTope = (momento: string) =>
    `La fecha de «${momento}» no puede ser posterior al ${formatearFechaLarga(desactivacion)}.`;

  if (nuevo.ceremoniaFechaHora && nuevo.ceremoniaFechaHora.getTime() > desactivacion.getTime()) {
    agregar(errores, "ceremoniaFechaHora", mensajeTope("Ceremonia"));
  }
  for (const momento of nuevo.itinerario) {
    if (momento.fechaHora.getTime() > desactivacion.getTime()) {
      agregar(errores, "itinerario", mensajeTope(momento.nombre));
    }
  }

  return errores;
}

/** Itinerario ordenado por fecha y hora; empates por orden de captura (RN-15). */
export function ordenarItinerario<M extends { fechaHora: Date; ordenCaptura: number }>(momentos: M[]): M[] {
  return [...momentos].sort(
    (a, b) => a.fechaHora.getTime() - b.fechaHora.getTime() || a.ordenCaptura - b.ordenCaptura,
  );
}
