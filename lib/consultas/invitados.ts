import "server-only";
import { db } from "@/lib/db";
import { requireAccesoInvitacion } from "@/lib/auth/dal";

// Encabezado del panel de una invitación (HU-12, HU-16). Verifica el acceso en la DAL antes de
// leer (RN-08): CLIENTE dueño o ADMIN. La lista de invitados está en lib/consultas/seguimiento.ts
// y el tablero en lib/consultas/resumen.ts.

/** Encabezado del panel de una invitación (layout). */
export async function obtenerEncabezadoPanel(invitacionId: string) {
  const { sesion, invitacion } = await requireAccesoInvitacion(invitacionId);
  const datos = await db.invitacion.findUniqueOrThrow({
    where: { id: invitacionId },
    select: { tipoEvento: true, festejados: true, fechaEvento: true, slug: true, cliente: { select: { id: true, nombreCompleto: true } } },
  });
  return {
    ...datos,
    activa: invitacion.activa,
    /** HU-16: el administrador ve y hace todo lo que el cliente puede. */
    comoAdmin: sesion.rol === "ADMIN",
    // HU-12: el CLIENTE solo puede consultar una invitación inactiva; el ADMIN siempre edita.
    soloLectura: sesion.rol === "CLIENTE" && !invitacion.activa,
  };
}
