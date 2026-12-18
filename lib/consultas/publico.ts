import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { ETIQUETA_PAGINA_PUBLICA } from "@/lib/consultas/etiquetas-cache";
import { anioCdmx } from "@/lib/fechas";
import type { TipoEvento } from "@/lib/generated/prisma/enums";

// Datos de la página pública `/` (HU-01): hero, trabajos y reseñas PUBLICADAS. No depende de la
// petición, así que se guarda en caché; las acciones del admin la invalidan con `updateTag`.
// No incluye datos personales: de cada reseña solo sale el primer nombre del cliente.

export type PaginaPublica = {
  hero: { video: string | null; imagen: string | null };
  trabajos: { id: string; titulo: string; tipoEvento: TipoEvento; url: string | null; imagen: string; ancho: number | null; alto: number | null }[];
  resenas: { id: string; calificacion: number; texto: string; firma: string; tipoEvento: TipoEvento }[];
};

export async function obtenerPaginaPublica(): Promise<PaginaPublica> {
  "use cache";
  cacheTag(ETIQUETA_PAGINA_PUBLICA);
  cacheLife("days");

  const [ajustes, trabajos, resenas] = await Promise.all([
    db.ajustes.findUnique({
      where: { id: 1 },
      select: { heroVideo: { select: { urlSegura: true } }, heroImagen: { select: { urlSegura: true } } },
    }),
    db.trabajoRealizado.findMany({
      orderBy: [{ orden: "asc" }, { creadoEn: "asc" }],
      select: { id: true, titulo: true, tipoEvento: true, url: true, imagen: { select: { urlSegura: true, ancho: true, alto: true } } },
    }),
    db.resena.findMany({
      where: { estado: "PUBLICADA" },
      orderBy: { actualizadoEn: "desc" },
      take: 12,
      select: {
        id: true,
        calificacion: true,
        texto: true,
        invitacion: { select: { tipoEvento: true, cliente: { select: { nombreCompleto: true } } } },
      },
    }),
  ]);

  return {
    hero: { video: ajustes?.heroVideo?.urlSegura ?? null, imagen: ajustes?.heroImagen?.urlSegura ?? null },
    trabajos: trabajos.map(({ imagen, ...trabajo }) => ({
      ...trabajo,
      imagen: imagen.urlSegura,
      ancho: imagen.ancho,
      alto: imagen.alto,
    })),
    resenas: resenas.map(({ invitacion, ...resena }) => ({
      ...resena,
      firma: invitacion.cliente.nombreCompleto.trim().split(/\s+/)[0],
      tipoEvento: invitacion.tipoEvento,
    })),
  };
}

/** Año (de CDMX) para el texto de derechos del pie. En caché por horas: cambia el 1 de enero. */
export async function anioActual(): Promise<number> {
  "use cache";
  cacheLife("hours");
  return anioCdmx();
}
