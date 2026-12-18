"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAccesoInvitacion, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { puedeModerar } from "@/lib/reglas/comentario";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { id } from "@/lib/validacion/comunes";

// Moderación de comentarios (HU-25, RN-11). CLIENTE dueño o ADMIN. Solo con visibilidad pública,
// aunque la sección Comentarios esté apagada. data-model.md → Confirmacion.estadoComentario,
// Invitacion.visibilidadComentarios, Invitacion.secComentarios.

const esquemaModerar = z.object({
  confirmacionId: id,
  estado: z.enum(["APROBADO", "OCULTO"]),
  /**
   * Fecha (ISO) del texto que el cliente tenía en pantalla. Si el invitado editó el comentario
   * mientras tanto, no se aprueba un texto que el cliente no ha leído.
   */
  version: z.string().max(40).optional(),
});

export async function moderarComentario(entrada: z.input<typeof esquemaModerar>): Promise<Resultado> {
  const datos = esquemaModerar.safeParse(entrada);
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);
  const { confirmacionId, estado, version } = datos.data;

  try {
    const confirmacion = await db.confirmacion.findUnique({
      where: { id: confirmacionId },
      select: {
        comentario: true,
        comentarioModificadoEn: true,
        invitado: { select: { invitacionId: true, invitacion: { select: { visibilidadComentarios: true } } } },
      },
    });
    if (!confirmacion) return fallo("Ese comentario no existe.");
    await requireAccesoInvitacion(confirmacion.invitado.invitacionId, { escritura: true });

    const permitido = puedeModerar(confirmacion.invitado.invitacion.visibilidadComentarios, confirmacion.comentario);
    if (!permitido.ok) return fallo(permitido.error);
    if (version && confirmacion.comentarioModificadoEn?.toISOString() !== version) {
      refresh();
      return fallo("El invitado cambió su comentario. Revisa la versión nueva antes de decidir.");
    }

    // Condición en la escritura: solo si el comentario sigue siendo el mismo (no se borró ni cambió).
    const { count } = await db.confirmacion.updateMany({
      where: { id: confirmacionId, comentario: confirmacion.comentario, comentarioModificadoEn: confirmacion.comentarioModificadoEn },
      data: { estadoComentario: estado },
    });
    refresh();
    if (count === 0) return fallo("El invitado cambió su comentario. Revisa la versión nueva antes de decidir.");
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
