// Construcción de URLs de entrega de Cloudinary (research R4). Sin secretos: se puede usar en el
// navegador (p. ej. como loader de next/image). Formato y calidad automáticos (f_auto,q_auto):
// HEIC y otros formatos se entregan convertidos al que soporte el navegador.

/** Inserta transformaciones en una URL segura de Cloudinary (`…/upload/…`). */
export function urlConTransformacion(urlSegura: string, transformacion: string): string {
  return urlSegura.replace("/upload/", `/upload/${transformacion}/`);
}

/** Imagen responsiva: ancho máximo `ancho`, sin agrandar. */
export function urlImagen(urlSegura: string, ancho: number, calidad: number | "auto" = "auto"): string {
  return urlConTransformacion(urlSegura, `f_auto,q_${calidad},c_limit,w_${Math.round(ancho)}`);
}

/** Póster (primer cuadro) de un video, como imagen. */
export function urlPosterVideo(urlSegura: string, ancho: number): string {
  return urlImagen(urlSegura, ancho).replace(/\.[a-z0-9]+$/i, ".jpg");
}

/** Loader para `next/image` con imágenes de Cloudinary. */
export function cargadorCloudinary({ src, width, quality }: { src: string; width: number; quality?: number }): string {
  return urlImagen(src, width, quality ?? "auto");
}
