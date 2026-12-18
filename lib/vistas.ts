import { db } from "@/lib/db";
import { estaActiva } from "@/lib/reglas/activacion";
import { PATRON_TOKEN } from "@/lib/tokens";

// Registro de vistas de un link personalizado (HU-34, research R8). data-model.md →
// Vista.visitanteId, Vista.fecha, Invitado.vistasTotales, Invitado.ultimaVistaEn. La usa la
// Server Action `registrarVista` después de descartar sesiones de cliente/admin; separada para
// probarla sin cookies (tests/integracion/vistas.test.ts).

/** Recargas del mismo visitante dentro de esta ventana cuentan como una sola vista. */
export const VENTANA_VISTA_MS = 30 * 60 * 1000;

export async function registrarVistaEnBd(
  token: string,
  visitanteId: string,
  ahora: Date = new Date(),
): Promise<{ registrada: boolean }> {
  if (!PATRON_TOKEN.test(token)) return { registrada: false };

  return db.$transaction(async (tx) => {
    // Bloquea al invitado: dos aperturas simultáneas del mismo visitante cuentan una sola vez.
    const [fila] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Invitado" WHERE token = ${token} FOR UPDATE`;
    if (!fila) return { registrada: false };

    const invitado = await tx.invitado.findUniqueOrThrow({
      where: { id: fila.id },
      select: { invitacion: { select: { modoActivacion: true, desactivacionAutomaticaEn: true } } },
    });
    // Una invitación inactiva solo muestra el aviso: no es una apertura de la invitación.
    if (!estaActiva(invitado.invitacion, ahora)) return { registrada: false };

    const reciente = await tx.vista.findFirst({
      where: { invitadoId: fila.id, visitanteId, fecha: { gt: new Date(ahora.getTime() - VENTANA_VISTA_MS) } },
      select: { id: true },
    });
    if (reciente) return { registrada: false };

    await tx.vista.create({ data: { invitadoId: fila.id, visitanteId, fecha: ahora } });
    await tx.invitado.update({
      where: { id: fila.id },
      data: { vistasTotales: { increment: 1 }, ultimaVistaEn: ahora },
    });
    return { registrada: true };
  });
}
