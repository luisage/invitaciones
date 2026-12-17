import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import { entorno } from "@/lib/entorno";
import type { TipoArchivo, UsoArchivo } from "@/lib/generated/prisma/enums";
import { LIMITE_BYTES, limiteEnMb, REGLAS_USO } from "@/lib/reglas/archivos";

export { MAXIMO_GALERIA, REGLAS_USO } from "@/lib/reglas/archivos";

// Cloudinary en el servidor (principio III, research R4): firma de parámetros fijos, verificación
// con la Admin API y borrado. Los archivos nunca pasan por una función de Vercel.
// El secreto (CLOUDINARY_API_SECRET) nunca sale de este módulo.

cloudinary.config({
  cloud_name: entorno.CLOUDINARY_CLOUD_NAME,
  api_key: entorno.CLOUDINARY_API_KEY,
  api_secret: entorno.CLOUDINARY_API_SECRET,
  secure: true,
});

type TipoRecurso = "image" | "video";

/** Carpeta fija por uso: `invitaciones/{id}/{uso}` o `publico/{uso}`. */
export function carpetaDe(uso: UsoArchivo, invitacionId: string | null): string {
  const nombre = uso.toLowerCase();
  return invitacionId ? `invitaciones/${invitacionId}/${nombre}` : `publico/${nombre}`;
}

export type FirmaSubida = {
  firma: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
  resourceType: TipoRecurso | "auto";
  allowedFormats: string;
};

/** Firma los parámetros fijos de una subida directa desde el navegador. */
export function firmarParametros(uso: UsoArchivo, invitacionId: string | null): FirmaSubida {
  const regla = REGLAS_USO[uso];
  const timestamp = Math.round(Date.now() / 1000);
  const folder = carpetaDe(uso, invitacionId);
  const allowedFormats = regla.formatos.join(",");
  const firma = cloudinary.utils.api_sign_request(
    { timestamp, folder, allowed_formats: allowedFormats },
    entorno.CLOUDINARY_API_SECRET,
  );
  return {
    firma,
    timestamp,
    apiKey: entorno.CLOUDINARY_API_KEY,
    cloudName: entorno.CLOUDINARY_CLOUD_NAME,
    folder,
    resourceType: regla.rutaSubida,
    allowedFormats,
  };
}

const esquemaRecurso = z.object({
  public_id: z.string(),
  resource_type: z.enum(["image", "video", "raw"]),
  format: z.string().optional().default(""),
  bytes: z.number(),
  secure_url: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
});

export type RecursoVerificado = {
  publicId: string;
  tipoRecurso: TipoRecurso;
  tipo: TipoArchivo;
  formato: string;
  bytes: number;
  urlSegura: string;
  ancho: number | null;
  alto: number | null;
};

/**
 * Consulta el recurso real en la Admin API (no se confía en lo que diga el navegador).
 * Devuelve null si no existe en ninguno de los tipos posibles para el uso.
 */
export async function obtenerRecurso(publicId: string, uso: UsoArchivo): Promise<RecursoVerificado | null> {
  const regla = REGLAS_USO[uso];
  const tiposAProbar: TipoRecurso[] =
    regla.rutaSubida === "auto" ? ["image", "video"] : [regla.rutaSubida];

  for (const tipoRecurso of tiposAProbar) {
    try {
      const datos = esquemaRecurso.parse(await cloudinary.api.resource(publicId, { resource_type: tipoRecurso }));
      if (datos.resource_type === "raw") return null;
      const tipo: TipoArchivo =
        uso === "MUSICA" ? "AUDIO" : datos.resource_type === "image" ? "IMAGEN" : "VIDEO";
      return {
        publicId: datos.public_id,
        tipoRecurso: datos.resource_type,
        tipo,
        formato: datos.format.toLowerCase(),
        bytes: datos.bytes,
        urlSegura: datos.secure_url,
        ancho: tipo === "AUDIO" ? null : (datos.width ?? null),
        alto: tipo === "AUDIO" ? null : (datos.height ?? null),
      };
    } catch {
      // No existe con este tipo de recurso; se prueba el siguiente.
    }
  }
  return null;
}

/** Motivo por el que un recurso no cumple las reglas de su uso, o null si cumple. */
export function motivoRechazo(recurso: RecursoVerificado, uso: UsoArchivo): string | null {
  const regla = REGLAS_USO[uso];
  if (!regla.tipos.includes(recurso.tipo)) return "Ese tipo de archivo no se permite aquí.";
  if (!regla.formatos.includes(recurso.formato)) {
    return `Formato no permitido. Usa: ${regla.formatos.join(", ").toUpperCase()}.`;
  }
  if (recurso.bytes > LIMITE_BYTES[recurso.tipo]) {
    return `El archivo supera el límite de ${limiteEnMb(recurso.tipo)} MB.`;
  }
  return null;
}

/** Tipo de recurso de Cloudinary para un archivo ya registrado. */
export function tipoRecursoDe(tipo: TipoArchivo): TipoRecurso {
  return tipo === "IMAGEN" ? "image" : "video";
}

/**
 * Borra en Cloudinary con reintentos. No lanza: si falla, registra el error en el log del
 * servidor (la BD ya no apunta al archivo, así que el usuario no ve nada roto).
 */
export async function destruirEnCloudinary(publicId: string, tipo: TipoArchivo, intentos = 3): Promise<boolean> {
  for (let intento = 1; intento <= intentos; intento++) {
    try {
      const respuesta: unknown = await cloudinary.uploader.destroy(publicId, {
        resource_type: tipoRecursoDe(tipo),
        invalidate: true,
      });
      const resultado = z.object({ result: z.string() }).safeParse(respuesta);
      if (resultado.success && (resultado.data.result === "ok" || resultado.data.result === "not found")) {
        return true;
      }
    } catch (error) {
      if (intento === intentos) {
        console.error(`[cloudinary] No se pudo borrar ${publicId}:`, error);
      }
    }
  }
  console.error(`[cloudinary] No se pudo borrar ${publicId} tras ${intentos} intentos.`);
  return false;
}
