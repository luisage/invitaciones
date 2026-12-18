"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { ErrorAcceso, requireAccesoInvitacion, requireAdmin, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import {
  carpetaDe,
  destruirEnCloudinary,
  firmarParametros,
  MAXIMO_GALERIA,
  motivoRechazo,
  obtenerRecurso,
  REGLAS_USO,
  type FirmaSubida,
} from "@/lib/cloudinary";
import { ETIQUETA_PAGINA_PUBLICA } from "@/lib/consultas/etiquetas-cache";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { id } from "@/lib/validacion/comunes";
import { UsoArchivo, type TipoArchivo } from "@/lib/generated/prisma/enums";

// Archivos en Cloudinary (principio III, contracts/acciones.md): firma, registro verificado,
// reemplazo y borrado. El archivo nunca pasa por el servidor: solo su publicId.

const usoArchivo = z.enum(Object.values(UsoArchivo) as [UsoArchivo, ...UsoArchivo[]], {
  error: "Uso de archivo inválido.",
});

/** Archivos que se ven en la página pública (hero y trabajos): al cambiar, se invalida su caché. */
function invalidarPaginaPublica(uso: UsoArchivo) {
  if (!REGLAS_USO[uso].deInvitacion) updateTag(ETIQUETA_PAGINA_PUBLICA);
}

const MENSAJE_GALERIA_LLENA = `La galería ya tiene ${MAXIMO_GALERIA} imágenes; elimina alguna para subir otra.`;

/**
 * Permisos por uso: los usos de invitación requieren acceso de escritura a ella y, para el
 * cliente, solo GALERIA (RN-09). Los usos de la página pública son solo del administrador.
 */
async function autorizarUso(uso: UsoArchivo, invitacionId: string | null | undefined): Promise<string | null> {
  if (REGLAS_USO[uso].deInvitacion) {
    if (!invitacionId) throw new ErrorAcceso("NO_ENCONTRADO");
    const { sesion } = await requireAccesoInvitacion(invitacionId, { escritura: true });
    if (sesion.rol === "CLIENTE" && uso !== "GALERIA") throw new ErrorAcceso("PROHIBIDO");
    return invitacionId;
  }
  await requireAdmin();
  return null;
}

async function galeriaLlena(invitacionId: string): Promise<boolean> {
  const total = await db.archivo.count({ where: { invitacionId, uso: "GALERIA" } });
  return total >= MAXIMO_GALERIA;
}

// ─── firmarSubida ───────────────────────────────────────────────────────────

const esquemaFirmar = z.object({ invitacionId: id.nullish(), uso: usoArchivo });

export async function firmarSubida(entrada: z.input<typeof esquemaFirmar>): Promise<Resultado<FirmaSubida>> {
  const datos = esquemaFirmar.safeParse(entrada);
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  try {
    const invitacionId = await autorizarUso(datos.data.uso, datos.data.invitacionId);
    if (datos.data.uso === "GALERIA" && invitacionId && (await galeriaLlena(invitacionId))) {
      return fallo(MENSAJE_GALERIA_LLENA);
    }
    return exito(firmarParametros(datos.data.uso, invitacionId));
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

// ─── registrarArchivo ───────────────────────────────────────────────────────

const esquemaRegistrar = z.object({
  publicId: z.string().min(1).max(300),
  uso: usoArchivo,
  invitacionId: id.nullish(),
  reemplazaArchivoId: id.nullish(),
});

export type ArchivoRegistrado = {
  id: string;
  urlSegura: string;
  tipo: TipoArchivo;
  formato: string;
  ancho: number | null;
  alto: number | null;
  orden: number;
};

type ArchivoAnterior = { id: string; publicId: string; tipo: TipoArchivo; orden: number };

export async function registrarArchivo(
  entrada: z.input<typeof esquemaRegistrar>,
): Promise<Resultado<ArchivoRegistrado>> {
  const datos = esquemaRegistrar.safeParse(entrada);
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);
  const { publicId, uso, reemplazaArchivoId } = datos.data;

  try {
    const invitacionId = await autorizarUso(uso, datos.data.invitacionId);

    // Solo se registran archivos subidos a la carpeta firmada para este uso.
    if (!publicId.startsWith(`${carpetaDe(uso, invitacionId)}/`)) {
      return fallo("El archivo no corresponde a esta subida.");
    }

    const recurso = await obtenerRecurso(publicId, uso);
    if (!recurso) return fallo("No encontramos el archivo subido. Intenta de nuevo.");

    const motivo = motivoRechazo(recurso, uso);
    if (motivo) {
      await destruirEnCloudinary(recurso.publicId, recurso.tipo);
      return fallo(motivo);
    }
    if (uso === "GALERIA" && invitacionId && (await galeriaLlena(invitacionId))) {
      await destruirEnCloudinary(recurso.publicId, recurso.tipo);
      return fallo(MENSAJE_GALERIA_LLENA);
    }

    // Archivos que este registro reemplaza (se borrarán en BD y en Cloudinary).
    let anteriores: ArchivoAnterior[] = [];
    const seleccion = { id: true, publicId: true, tipo: true, orden: true } as const;
    if (reemplazaArchivoId) {
      const reemplazado = await db.archivo.findUnique({ where: { id: reemplazaArchivoId }, select: { ...seleccion, uso: true, invitacionId: true } });
      if (!reemplazado || reemplazado.uso !== uso || reemplazado.invitacionId !== invitacionId) {
        await destruirEnCloudinary(recurso.publicId, recurso.tipo);
        return fallo("El archivo que quieres reemplazar no existe.");
      }
      anteriores = [reemplazado];
    } else if (REGLAS_USO[uso].unico) {
      anteriores = await db.archivo.findMany({ where: { uso, invitacionId }, select: seleccion });
    }

    const orden =
      uso === "CARRUSEL" || uso === "GALERIA"
        ? (anteriores[0]?.orden ??
          ((await db.archivo.aggregate({ where: { uso, invitacionId }, _max: { orden: true } }))._max.orden ?? -1) + 1)
        : 0;

    const nuevo = await db.$transaction(async (tx) => {
      const creado = await tx.archivo.create({
        data: {
          invitacionId,
          uso,
          tipo: recurso.tipo,
          publicId: recurso.publicId,
          urlSegura: recurso.urlSegura,
          formato: recurso.formato,
          bytes: recurso.bytes,
          ancho: recurso.ancho,
          alto: recurso.alto,
          orden,
        },
      });

      // Apuntar al archivo nuevo antes de borrar el anterior: la BD nunca apunta a uno borrado.
      if (uso === "MUSICA" && invitacionId) {
        await tx.invitacion.update({ where: { id: invitacionId }, data: { musicaArchivoId: creado.id } });
      }
      if (uso === "HERO_IMAGEN" || uso === "HERO_VIDEO") {
        const campo = uso === "HERO_IMAGEN" ? "heroImagenId" : "heroVideoId";
        await tx.ajustes.update({ where: { id: 1 }, data: { [campo]: creado.id } });
      }
      if (uso === "TRABAJO" && anteriores.length > 0) {
        await tx.trabajoRealizado.updateMany({
          where: { imagenId: { in: anteriores.map((a) => a.id) } },
          data: { imagenId: creado.id },
        });
      }

      if (anteriores.length > 0) {
        await tx.archivo.deleteMany({ where: { id: { in: anteriores.map((a) => a.id) } } });
      }
      return creado;
    });

    for (const anterior of anteriores) {
      await destruirEnCloudinary(anterior.publicId, anterior.tipo);
    }
    invalidarPaginaPublica(uso);

    return exito({
      id: nuevo.id,
      urlSegura: nuevo.urlSegura,
      tipo: nuevo.tipo,
      formato: nuevo.formato,
      ancho: nuevo.ancho,
      alto: nuevo.alto,
      orden: nuevo.orden,
    });
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

// ─── eliminarArchivo ────────────────────────────────────────────────────────

const esquemaEliminar = z.object({ archivoId: id });

export async function eliminarArchivo(entrada: z.input<typeof esquemaEliminar>): Promise<Resultado> {
  const datos = esquemaEliminar.safeParse(entrada);
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  try {
    const archivo = await db.archivo.findUnique({
      where: { id: datos.data.archivoId },
      include: { trabajo: { select: { id: true } } },
    });
    if (!archivo) {
      // Sin permisos verificados no se revela si existe.
      await requireAdmin();
      return fallo("Ese archivo ya no existe.");
    }

    await autorizarUso(archivo.uso, archivo.invitacionId);

    if (archivo.trabajo) {
      return fallo("Esta imagen pertenece a un trabajo realizado: reemplázala o elimina el trabajo.");
    }

    // Primero la BD (las referencias de música y hero quedan en null), luego Cloudinary.
    await db.archivo.delete({ where: { id: archivo.id } });
    await destruirEnCloudinary(archivo.publicId, archivo.tipo);
    invalidarPaginaPublica(archivo.uso);
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
