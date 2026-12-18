import "server-only";
import { db } from "@/lib/db";
import { requireAccesoInvitacion } from "@/lib/auth/dal";
import { formatearDiaCortoYHora } from "@/lib/fechas";
import { textoConfirmacion } from "@/lib/reglas/seguimiento";

// Comentarios de una invitación para el panel (HU-25): uno por invitado (RN-14), con su estado.
// El cliente los ve todos —públicos o privados, con la sección encendida o apagada—.

const ORDEN_ESTADO = { PENDIENTE: 0, APROBADO: 1, OCULTO: 2 } as const;

export async function listarComentarios(invitacionId: string) {
  const { sesion, invitacion } = await requireAccesoInvitacion(invitacionId);
  const datos = await db.invitacion.findUniqueOrThrow({
    where: { id: invitacionId },
    select: {
      visibilidadComentarios: true,
      secComentarios: true,
      invitados: {
        where: { confirmacion: { comentario: { not: null } } },
        select: {
          nombre: true,
          confirmacion: {
            select: {
              id: true,
              asiste: true,
              pasesConfirmados: true,
              comentario: true,
              estadoComentario: true,
              comentarioModificadoEn: true,
            },
          },
        },
      },
    },
  });

  const comentarios = datos.invitados
    .flatMap(({ nombre, confirmacion }) => (confirmacion?.comentario ? [{ nombre, confirmacion }] : []))
    .map(({ nombre, confirmacion }) => ({
      confirmacionId: confirmacion.id,
      firma: nombre,
      texto: confirmacion.comentario!,
      estado: confirmacion.estadoComentario ?? "PENDIENTE",
      respuesta: textoConfirmacion({ confirmacion }),
      modificado: confirmacion.comentarioModificadoEn ? formatearDiaCortoYHora(confirmacion.comentarioModificadoEn) : null,
      modificadoEn: confirmacion.comentarioModificadoEn?.getTime() ?? 0,
      version: confirmacion.comentarioModificadoEn?.toISOString() ?? "",
    }))
    // Pendientes primero; dentro de cada estado, los más recientes arriba.
    .sort((a, b) => ORDEN_ESTADO[a.estado] - ORDEN_ESTADO[b.estado] || b.modificadoEn - a.modificadoEn);

  return {
    publicos: datos.visibilidadComentarios === "PUBLICOS",
    seccionEncendida: datos.secComentarios,
    soloLectura: sesion.rol === "CLIENTE" && !invitacion.activa,
    comentarios,
  };
}

export type ComentariosDelPanel = Awaited<ReturnType<typeof listarComentarios>>;
export type ComentarioDelPanel = ComentariosDelPanel["comentarios"][number];
