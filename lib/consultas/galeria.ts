import "server-only";
import { db } from "@/lib/db";
import { requireAccesoInvitacion } from "@/lib/auth/dal";
import { MAXIMO_GALERIA } from "@/lib/reglas/archivos";

// Galería de una invitación para el panel (HU-26). data-model.md → Archivo.uso (GALERIA),
// Archivo.bytes, Archivo.formato. Verifica el acceso en la DAL (RN-08).

export async function obtenerGaleria(invitacionId: string) {
  const { sesion, invitacion } = await requireAccesoInvitacion(invitacionId);
  const datos = await db.invitacion.findUniqueOrThrow({
    where: { id: invitacionId },
    select: {
      secGaleria: true,
      archivos: {
        where: { uso: "GALERIA" },
        orderBy: [{ orden: "asc" }, { creadoEn: "asc" }],
        select: { id: true, urlSegura: true, formato: true, bytes: true, ancho: true, alto: true },
      },
    },
  });
  return {
    invitacionId,
    seccionEncendida: datos.secGaleria,
    soloLectura: sesion.rol === "CLIENTE" && !invitacion.activa,
    maximo: MAXIMO_GALERIA,
    imagenes: datos.archivos,
  };
}

export type GaleriaDelPanel = Awaited<ReturnType<typeof obtenerGaleria>>;
