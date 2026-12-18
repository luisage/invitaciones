import { db } from "@/lib/db";
import { mensajeDisponibles, validarLimitePases } from "@/lib/reglas/pases";
import { exito, fallo, type Resultado } from "@/lib/resultado";
import { generarToken } from "@/lib/tokens";
import { normalizarNombre, type DatosInvitado } from "@/lib/validacion/invitados";

// Alta/edición de un invitado en una transacción (RN-05, RN-10, RN-12). Lo usa la Server Action
// `guardarInvitado` después de verificar el acceso; separado para probarlo sin cookies
// (tests/integracion/limite-pases.test.ts).

export const INVITADO_NO_EXISTE = "Ese invitado no existe.";

export async function guardarInvitadoEnBd(datos: DatosInvitado): Promise<Resultado<{ id: string }>> {
  const { invitacionId, invitadoId, nombre, pases, telefono, notas } = datos;

  return db.$transaction(async (tx): Promise<Resultado<{ id: string }>> => {
    // Bloquea la invitación: dos altas simultáneas (p. ej. cliente y admin) se ejecutan una tras
    // otra y la segunda ya suma los pases de la primera (research R22).
    const bloqueada = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Invitacion" WHERE id = ${invitacionId} FOR UPDATE`;
    if (bloqueada.length === 0) return fallo("Esa invitación no existe.");

    let pasesAnteriores = 0;
    if (invitadoId) {
      const anterior = await tx.invitado.findFirst({
        where: { id: invitadoId, invitacionId },
        select: { pases: true, confirmacion: { select: { asiste: true, pasesConfirmados: true } } },
      });
      if (!anterior) return fallo(INVITADO_NO_EXISTE);
      // RN-05: no se le puede asignar menos de lo que ya confirmó.
      const confirmados = anterior.confirmacion?.asiste ? anterior.confirmacion.pasesConfirmados : 0;
      if (pases < confirmados) {
        const mensaje = `Este invitado ya confirmó ${confirmados} ${confirmados === 1 ? "pase" : "pases"}; no puedes asignarle menos.`;
        return fallo(mensaje, { pases: [mensaje] });
      }
      pasesAnteriores = anterior.pases;
    }

    const suma = await tx.invitado.aggregate({ where: { invitacionId }, _sum: { pases: true } });
    const limite = validarLimitePases({ actual: suma._sum.pases ?? 0, nuevos: pases, anteriores: pasesAnteriores });
    if (!limite.ok && "disponibles" in limite) {
      const mensaje = mensajeDisponibles(limite.disponibles);
      return fallo(mensaje, { pases: [mensaje] }, { codigo: "LIMITE_PASES", disponibles: limite.disponibles });
    }

    const columnas = { nombre, nombreNormalizado: normalizarNombre(nombre), pases, telefono, notas };
    if (invitadoId) {
      await tx.invitado.update({ where: { id: invitadoId }, data: columnas });
      return exito({ id: invitadoId });
    }
    // Nuevo invitado → su link personalizado (RN-10).
    const creado = await tx.invitado.create({
      data: { invitacionId, ...columnas, token: generarToken() },
      select: { id: true },
    });
    return exito({ id: creado.id });
  });
}
