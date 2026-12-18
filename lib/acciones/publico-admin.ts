"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { destruirEnCloudinary } from "@/lib/cloudinary";
import { ETIQUETA_PAGINA_PUBLICA } from "@/lib/consultas/etiquetas-cache";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import {
  esquemaEliminarTrabajo,
  esquemaMensajeAtendido,
  esquemaModerarResena,
  esquemaOrdenarTrabajos,
  esquemaTrabajo,
} from "@/lib/validacion/publico-admin";

// Administración de la página pública, solo administrador (HU-15, contracts/acciones.md):
// reseñas, trabajos realizados y mensajes de contacto. Lo que cambia la página pública invalida
// su caché (`updateTag`).

function erroresDe(error: z.ZodError) {
  return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(error).fieldErrors);
}

/** Imágenes de trabajos subidas pero nunca guardadas (formulario abandonado) de hace más de 1 h. */
async function limpiarImagenesSinTrabajo(excepto: string) {
  const huerfanas = await db.archivo.findMany({
    where: { uso: "TRABAJO", trabajo: null, id: { not: excepto }, creadoEn: { lt: new Date(Date.now() - 60 * 60 * 1000) } },
    select: { id: true, publicId: true, tipo: true },
  });
  for (const archivo of huerfanas) {
    await db.archivo.delete({ where: { id: archivo.id } });
    await destruirEnCloudinary(archivo.publicId, archivo.tipo);
  }
}

// ─── Reseñas ────────────────────────────────────────────────────────────────

export async function moderarResena(entrada: z.input<typeof esquemaModerarResena>): Promise<Resultado> {
  const datos = esquemaModerarResena.safeParse(entrada);
  if (!datos.success) return erroresDe(datos.error);
  try {
    await requireAdmin();
    const { count } = await db.resena.updateMany({ where: { id: datos.data.resenaId }, data: { estado: datos.data.estado } });
    if (count === 0) return fallo("Esa reseña no existe.");
    updateTag(ETIQUETA_PAGINA_PUBLICA);
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

// ─── Trabajos realizados ────────────────────────────────────────────────────

/**
 * Alta o edición. La imagen se sube antes (uso TRABAJO); al reemplazarla en un trabajo existente,
 * `registrarArchivo` apunta el trabajo a la nueva y borra la anterior en Cloudinary (T035).
 */
export async function guardarTrabajo(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaTrabajo.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);
  const { trabajoId, imagenId, ...campos } = datos.data;

  try {
    await requireAdmin();
    const imagen = await db.archivo.findUnique({
      where: { id: imagenId },
      select: { uso: true, trabajo: { select: { id: true } } },
    });
    if (!imagen || imagen.uso !== "TRABAJO") return fallo("Sube la imagen del trabajo.", { imagenId: ["Sube la imagen del trabajo."] });
    if (imagen.trabajo && imagen.trabajo.id !== trabajoId) return fallo("Esa imagen ya pertenece a otro trabajo.");

    if (trabajoId) {
      const { count } = await db.trabajoRealizado.updateMany({ where: { id: trabajoId }, data: { ...campos, imagenId } });
      if (count === 0) return fallo("Ese trabajo no existe.");
    } else {
      const ultimo = await db.trabajoRealizado.aggregate({ _max: { orden: true } });
      await db.trabajoRealizado.create({ data: { ...campos, imagenId, orden: (ultimo._max.orden ?? -1) + 1 } });
    }
    await limpiarImagenesSinTrabajo(imagenId);
    updateTag(ETIQUETA_PAGINA_PUBLICA);
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

/** Borra el trabajo y su imagen (BD y Cloudinary). */
export async function eliminarTrabajo(entrada: z.input<typeof esquemaEliminarTrabajo>): Promise<Resultado> {
  const datos = esquemaEliminarTrabajo.safeParse(entrada);
  if (!datos.success) return erroresDe(datos.error);
  try {
    await requireAdmin();
    const trabajo = await db.trabajoRealizado.findUnique({
      where: { id: datos.data.trabajoId },
      select: { id: true, imagen: { select: { id: true, publicId: true, tipo: true } } },
    });
    if (!trabajo) return fallo("Ese trabajo no existe.");
    await db.$transaction([
      db.trabajoRealizado.delete({ where: { id: trabajo.id } }),
      db.archivo.delete({ where: { id: trabajo.imagen.id } }),
    ]);
    await destruirEnCloudinary(trabajo.imagen.publicId, trabajo.imagen.tipo);
    updateTag(ETIQUETA_PAGINA_PUBLICA);
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

/** `ids` en el orden nuevo (todos los trabajos). */
export async function ordenarTrabajos(entrada: z.input<typeof esquemaOrdenarTrabajos>): Promise<Resultado> {
  const datos = esquemaOrdenarTrabajos.safeParse(entrada);
  if (!datos.success) return erroresDe(datos.error);
  try {
    await requireAdmin();
    await db.$transaction(
      datos.data.ids.map((trabajoId, orden) => db.trabajoRealizado.updateMany({ where: { id: trabajoId }, data: { orden } })),
    );
    updateTag(ETIQUETA_PAGINA_PUBLICA);
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

// ─── Mensajes de contacto ───────────────────────────────────────────────────

export async function marcarMensajeAtendido(entrada: z.input<typeof esquemaMensajeAtendido>): Promise<Resultado> {
  const datos = esquemaMensajeAtendido.safeParse(entrada);
  if (!datos.success) return erroresDe(datos.error);
  try {
    await requireAdmin();
    const { count } = await db.mensajeContacto.updateMany({
      where: { id: datos.data.mensajeId },
      data: { atendido: datos.data.atendido },
    });
    if (count === 0) return fallo("Ese mensaje no existe.");
    refresh();
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
