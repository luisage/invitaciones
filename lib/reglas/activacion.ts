import type { ModoActivacion } from "@/lib/generated/prisma/enums";

// Regla pura de activación (research R6, HU-12). Estado calculado, sin cron.

export type DatosActivacion = {
  modoActivacion: ModoActivacion;
  desactivacionAutomaticaEn: Date;
};

export function estaActiva(invitacion: DatosActivacion, ahora: Date = new Date()): boolean {
  switch (invitacion.modoActivacion) {
    case "ACTIVA_MANUAL":
      return true;
    case "INACTIVA_MANUAL":
      return false;
    case "AUTOMATICO":
      return ahora.getTime() <= invitacion.desactivacionAutomaticaEn.getTime();
  }
}

/** "Activar": AUTOMATICO si aún no vence; ACTIVA_MANUAL si ya venció. */
export function modoAlActivar(
  invitacion: Pick<DatosActivacion, "desactivacionAutomaticaEn">,
  ahora: Date = new Date(),
): ModoActivacion {
  return ahora.getTime() <= invitacion.desactivacionAutomaticaEn.getTime()
    ? "AUTOMATICO"
    : "ACTIVA_MANUAL";
}

/** "Desactivar": siempre INACTIVA_MANUAL. */
export function modoAlDesactivar(): ModoActivacion {
  return "INACTIVA_MANUAL";
}
