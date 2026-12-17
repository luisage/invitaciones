import type { TipoArchivo, UsoArchivo } from "@/lib/generated/prisma/enums";

// Reglas de archivos por uso (principio III, HU-26). Sin secretos: las usa el navegador para
// prevalidar antes de subir y el servidor (lib/cloudinary.ts) para verificar después.

const MB = 1024 * 1024;

export const LIMITE_BYTES: Record<TipoArchivo, number> = {
  IMAGEN: 10 * MB,
  VIDEO: 100 * MB,
  AUDIO: 15 * MB,
};

export const MAXIMO_GALERIA = 30;

const FORMATOS: Record<TipoArchivo, string[]> = {
  IMAGEN: ["jpg", "jpeg", "png", "webp", "heic"],
  VIDEO: ["mp4", "mov", "webm"],
  AUDIO: ["mp3", "m4a", "aac", "ogg", "wav"],
};

export type ReglaUso = {
  /** Tipos de archivo aceptados para este uso. */
  tipos: readonly TipoArchivo[];
  /** Ruta de subida de Cloudinary: `auto` cuando el uso acepta imagen o video. */
  rutaSubida: "image" | "video" | "auto";
  formatos: string[];
  /** true: pertenece a una invitación; false: página pública. */
  deInvitacion: boolean;
  /** true: solo un archivo vigente por uso (al registrar otro, el anterior se borra). */
  unico: boolean;
};

const imagen = { tipos: ["IMAGEN"], rutaSubida: "image", formatos: FORMATOS.IMAGEN } as const;

export const REGLAS_USO: Record<UsoArchivo, ReglaUso> = {
  PORTADA: {
    tipos: ["IMAGEN", "VIDEO"],
    rutaSubida: "auto",
    formatos: [...FORMATOS.IMAGEN, ...FORMATOS.VIDEO],
    deInvitacion: true,
    unico: true,
  },
  CARRUSEL: { ...imagen, formatos: [...imagen.formatos], tipos: [...imagen.tipos], deInvitacion: true, unico: false },
  GALERIA: { ...imagen, formatos: [...imagen.formatos], tipos: [...imagen.tipos], deInvitacion: true, unico: false },
  // Cloudinary guarda el audio como recurso de tipo "video".
  MUSICA: { tipos: ["AUDIO"], rutaSubida: "video", formatos: FORMATOS.AUDIO, deInvitacion: true, unico: true },
  TRABAJO: { ...imagen, formatos: [...imagen.formatos], tipos: [...imagen.tipos], deInvitacion: false, unico: false },
  HERO_IMAGEN: { ...imagen, formatos: [...imagen.formatos], tipos: [...imagen.tipos], deInvitacion: false, unico: true },
  HERO_VIDEO: { tipos: ["VIDEO"], rutaSubida: "video", formatos: FORMATOS.VIDEO, deInvitacion: false, unico: true },
};

/** Tipo de archivo según su extensión, o null si no está permitido para el uso. */
export function tipoPorExtension(nombre: string, uso: UsoArchivo): TipoArchivo | null {
  const extension = nombre.split(".").pop()?.toLowerCase() ?? "";
  const regla = REGLAS_USO[uso];
  if (!regla.formatos.includes(extension)) return null;
  return regla.tipos.find((tipo) => FORMATOS[tipo].includes(extension)) ?? null;
}

/** Prevalidación en el navegador: mensaje de error en es-MX, o null si el archivo es válido. */
export function validarArchivoLocal(archivo: { name: string; size: number }, uso: UsoArchivo): string | null {
  const tipo = tipoPorExtension(archivo.name, uso);
  if (!tipo) {
    return `Formato no permitido. Usa: ${REGLAS_USO[uso].formatos.join(", ").toUpperCase()}.`;
  }
  if (archivo.size > LIMITE_BYTES[tipo]) {
    return `"${archivo.name}" supera el límite de ${LIMITE_BYTES[tipo] / MB} MB.`;
  }
  return null;
}

export function limiteEnMb(tipo: TipoArchivo): number {
  return LIMITE_BYTES[tipo] / MB;
}
