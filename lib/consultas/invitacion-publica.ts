import "server-only";
import { db } from "@/lib/db";
import { getSesion } from "@/lib/auth/dal";
import { estaActiva } from "@/lib/reglas/activacion";
import { ordenarItinerario } from "@/lib/reglas/fechas-invitacion";
import { PATRON_TOKEN } from "@/lib/tokens";
import type {
  TipoArchivo,
  TipoEvento,
  TipoPortada,
  TipografiaTitulos,
} from "@/lib/generated/prisma/enums";

// Datos PÚBLICOS de una invitación (principio VIII): nunca incluye teléfonos ni notas de
// invitados, ni datos del cliente, ni de otros invitados salvo el nombre que firma un comentario
// aprobado y público. Lo usan la vista previa y el link personalizado.

export type ArchivoPublico = { urlSegura: string; tipo: TipoArchivo; ancho: number | null; alto: number | null };

export type InvitacionPublica = {
  id: string;
  slug: string;
  activa: boolean;
  tipoEvento: TipoEvento;
  festejados: string;
  frase: string | null;
  fechaEvento: Date;
  fechaLimiteConfirmacion: Date;
  colorPrincipal: string;
  colorSecundario: string;
  tipografiaTitulos: TipografiaTitulos;
  tipoPortada: TipoPortada;
  portada: ArchivoPublico | null;
  carrusel: ArchivoPublico[];
  musica: ArchivoPublico | null;
  secciones: {
    cuentaRegresiva: boolean;
    evento: boolean;
    ceremonia: boolean;
    itinerario: boolean;
    galeria: boolean;
    regalos: boolean;
    vestimenta: boolean;
    confirmacion: boolean;
    /** Lista de comentarios: solo si la sección está activa Y la visibilidad es pública. */
    comentarios: boolean;
  };
  /** Visibilidad PUBLICOS: el comentario del invitado puede mostrarse tras aprobarse (HU-25). */
  comentariosPublicos: boolean;
  evento: { lugar: string; direccion: string; mapsUrl: string } | null;
  ceremonia: { lugar: string; direccion: string; mapsUrl: string; fechaHora: Date } | null;
  itinerario: { nombre: string; fechaHora: Date }[];
  codigoVestimenta: string | null;
  galeria: ArchivoPublico[];
  regalos: { tienda: string; url: string }[];
  datosTransferencia: string | null;
  comentariosAprobados: { firma: string; texto: string }[];
};

const archivo = { select: { urlSegura: true, tipo: true, ancho: true, alto: true } } as const;

async function buscarPorSlug(slug: string) {
  return db.invitacion.findUnique({
    where: { slug },
    include: {
      musica: archivo,
      archivos: {
        where: { uso: { in: ["PORTADA", "CARRUSEL", "GALERIA"] } },
        orderBy: { orden: "asc" },
        select: { uso: true, urlSegura: true, tipo: true, ancho: true, alto: true },
      },
      itinerario: { select: { nombre: true, fechaHora: true, ordenCaptura: true } },
      regalos: { orderBy: { orden: "asc" }, select: { tienda: true, url: true } },
    },
  });
}

type Fila = NonNullable<Awaited<ReturnType<typeof buscarPorSlug>>>;

async function aPublica(fila: Fila, ahora: Date): Promise<InvitacionPublica> {
  const delUso = (uso: string) =>
    fila.archivos.filter((a) => a.uso === uso).map(({ urlSegura, tipo, ancho, alto }) => ({ urlSegura, tipo, ancho, alto }));
  const listaComentarios = fila.secComentarios && fila.visibilidadComentarios === "PUBLICOS";

  // Solo comentarios APROBADOS, firmados con el nombre del invitado (HU-25, HU-31, RN-11).
  const comentariosAprobados = listaComentarios
    ? (
        await db.confirmacion.findMany({
          where: { invitado: { invitacionId: fila.id }, estadoComentario: "APROBADO", comentario: { not: null } },
          orderBy: { comentarioModificadoEn: "desc" },
          select: { comentario: true, invitado: { select: { nombre: true } } },
        })
      ).map((c) => ({ firma: c.invitado.nombre, texto: c.comentario ?? "" }))
    : [];

  return {
    id: fila.id,
    slug: fila.slug,
    activa: estaActiva(fila, ahora),
    tipoEvento: fila.tipoEvento,
    festejados: fila.festejados,
    frase: fila.frase,
    fechaEvento: fila.fechaEvento,
    fechaLimiteConfirmacion: fila.fechaLimiteConfirmacion,
    colorPrincipal: fila.colorPrincipal,
    colorSecundario: fila.colorSecundario,
    tipografiaTitulos: fila.tipografiaTitulos,
    tipoPortada: fila.tipoPortada,
    portada: delUso("PORTADA")[0] ?? null,
    carrusel: delUso("CARRUSEL"),
    musica: fila.musica,
    secciones: {
      cuentaRegresiva: fila.secCuentaRegresiva,
      evento: fila.secEvento && !!fila.eventoLugar,
      ceremonia: fila.secCeremonia && !!fila.ceremoniaLugar && !!fila.ceremoniaFechaHora,
      itinerario: fila.secItinerario && fila.itinerario.length > 0,
      galeria: fila.secGaleria,
      regalos: fila.secRegalos && (fila.regalos.length > 0 || !!fila.datosTransferencia),
      vestimenta: fila.secVestimenta && !!fila.codigoVestimenta,
      confirmacion: fila.secConfirmacion,
      comentarios: listaComentarios,
    },
    comentariosPublicos: fila.visibilidadComentarios === "PUBLICOS",
    evento:
      fila.secEvento && fila.eventoLugar
        ? { lugar: fila.eventoLugar, direccion: fila.eventoDireccion ?? "", mapsUrl: fila.eventoMapsUrl ?? "" }
        : null,
    ceremonia:
      fila.secCeremonia && fila.ceremoniaLugar && fila.ceremoniaFechaHora
        ? {
            lugar: fila.ceremoniaLugar,
            direccion: fila.ceremoniaDireccion ?? "",
            mapsUrl: fila.ceremoniaMapsUrl ?? "",
            fechaHora: fila.ceremoniaFechaHora,
          }
        : null,
    itinerario: ordenarItinerario(fila.itinerario).map(({ nombre, fechaHora }) => ({ nombre, fechaHora })),
    codigoVestimenta: fila.codigoVestimenta,
    galeria: delUso("GALERIA"),
    regalos: fila.regalos,
    datosTransferencia: fila.datosTransferencia,
    comentariosAprobados,
  };
}

/** Invitación por slug para el link personalizado (sin verificación de sesión). */
export async function obtenerInvitacionPublica(slug: string, ahora: Date = new Date()): Promise<InvitacionPublica | null> {
  const fila = await buscarPorSlug(slug);
  return fila ? aPublica(fila, ahora) : null;
}

export type InvitadoPublico = {
  nombre: string;
  pases: number;
  token: string;
  confirmacion: { asiste: boolean; pasesConfirmados: number; comentario: string | null } | null;
};

/**
 * Link personalizado `/i/{slug}/{token}` (HU-30–32): solo el invitado de ESA invitación. Token
 * inexistente o de otra invitación → null (404). Del invitado solo sale su nombre, sus pases y
 * su propia respuesta (nunca teléfono ni notas).
 */
export async function obtenerInvitacionPorToken(
  slug: string,
  token: string,
  ahora: Date = new Date(),
): Promise<{ invitacion: InvitacionPublica; invitado: InvitadoPublico } | null> {
  if (!PATRON_TOKEN.test(token)) return null;
  const invitado = await db.invitado.findUnique({
    where: { token },
    select: {
      nombre: true,
      pases: true,
      token: true,
      invitacion: { select: { slug: true } },
      confirmacion: { select: { asiste: true, pasesConfirmados: true, comentario: true } },
    },
  });
  if (!invitado || invitado.invitacion.slug !== slug) return null;
  const fila = await buscarPorSlug(slug);
  if (!fila) return null;
  return {
    invitacion: await aPublica(fila, ahora),
    invitado: { nombre: invitado.nombre, pases: invitado.pases, token: invitado.token, confirmacion: invitado.confirmacion },
  };
}

/**
 * Vista previa (HU-35, research R7): solo el cliente dueño o el administrador. En cualquier otro
 * caso (sin sesión, otro cliente, slug inexistente) devuelve null → la página responde 404 sin
 * revelar si existe.
 */
export async function obtenerVistaPrevia(slug: string): Promise<InvitacionPublica | null> {
  const sesion = await getSesion();
  if (!sesion) return null;
  const fila = await buscarPorSlug(slug);
  if (!fila) return null;
  if (sesion.rol === "CLIENTE" && fila.clienteId !== sesion.clienteId) return null;
  return aPublica(fila, new Date());
}

/** Datos mínimos para el archivo .ics (solo si la invitación existe y está activa). */
export async function obtenerDatosCalendario(slug: string) {
  const fila = await db.invitacion.findUnique({
    where: { slug },
    select: {
      slug: true,
      festejados: true,
      tipoEvento: true,
      fechaEvento: true,
      secEvento: true,
      eventoLugar: true,
      eventoDireccion: true,
      modoActivacion: true,
      desactivacionAutomaticaEn: true,
    },
  });
  if (!fila || !estaActiva(fila)) return null;
  return fila;
}
