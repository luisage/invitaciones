import { db } from "@/lib/db";
import { estaActiva } from "@/lib/reglas/activacion";
import { siguienteEstadoComentario } from "@/lib/reglas/comentario";
import { MENSAJE_CIERRE, puedeConfirmar, validarPasesConfirmados } from "@/lib/reglas/confirmacion";
import { exito, fallo, type Resultado } from "@/lib/resultado";
import type { DatosConfirmacion } from "@/lib/validacion/confirmacion";

// Escritura de la confirmación con su comentario (HU-32, RN-05, RN-06, RN-14, research R10/R21).
// La usa la Server Action `confirmarAsistencia` después del límite de envíos; separada para
// probarla sin encabezados de la petición (tests/integracion/confirmacion.test.ts).

export const LINK_NO_VALIDO = "Esta invitación no existe o fue retirada.";

export type ResumenConfirmacion = {
  nombre: string;
  asiste: boolean;
  pasesConfirmados: number;
  comentario: string | null;
};

export async function registrarConfirmacion(
  datos: DatosConfirmacion,
  ahora: Date = new Date(),
): Promise<Resultado<ResumenConfirmacion>> {
  return db.$transaction(async (tx): Promise<Resultado<ResumenConfirmacion>> => {
    // Bloquea al invitado: dos envíos simultáneos del mismo link se aplican uno tras otro y el
    // segundo calcula el estado del comentario sobre el resultado del primero.
    const [fila] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Invitado" WHERE token = ${datos.token} FOR UPDATE`;
    if (!fila) return fallo(LINK_NO_VALIDO);

    // Se releen pases y fecha límite dentro de la transacción (research R10).
    const invitado = await tx.invitado.findUniqueOrThrow({
      where: { id: fila.id },
      select: {
        nombre: true,
        pases: true,
        confirmacion: { select: { comentario: true, estadoComentario: true } },
        invitacion: {
          select: {
            secConfirmacion: true,
            fechaLimiteConfirmacion: true,
            modoActivacion: true,
            desactivacionAutomaticaEn: true,
          },
        },
      },
    });

    const abierta = puedeConfirmar(
      {
        activa: estaActiva(invitado.invitacion, ahora),
        secConfirmacion: invitado.invitacion.secConfirmacion,
        fechaLimiteConfirmacion: invitado.invitacion.fechaLimiteConfirmacion,
      },
      ahora,
    );
    if (!abierta.ok) return fallo(MENSAJE_CIERRE[abierta.motivo], undefined, { codigo: abierta.motivo });

    const pases = validarPasesConfirmados({ asiste: datos.asiste, pases: datos.pases }, invitado.pases);
    if (!pases.ok) return fallo(pases.error, { pases: [pases.error] });

    const comentario = siguienteEstadoComentario(invitado.confirmacion, datos.comentario);
    const respuesta = { asiste: datos.asiste, pasesConfirmados: pases.pasesConfirmados, modificadoEn: ahora };
    const columnasComentario = {
      comentario: comentario.comentario,
      estadoComentario: comentario.estadoComentario,
    };
    const fechaComentario = comentario.comentario ? ahora : null;

    // Una sola Confirmacion por invitado (invitadoId único): respuesta y comentario juntos.
    await tx.confirmacion.upsert({
      where: { invitadoId: fila.id },
      create: { invitadoId: fila.id, ...respuesta, ...columnasComentario, comentarioModificadoEn: fechaComentario },
      update: {
        ...respuesta,
        ...columnasComentario,
        ...(comentario.cambio ? { comentarioModificadoEn: fechaComentario } : {}),
      },
    });

    return exito({
      nombre: invitado.nombre,
      asiste: datos.asiste,
      pasesConfirmados: pases.pasesConfirmados,
      comentario: comentario.comentario,
    });
  });
}
