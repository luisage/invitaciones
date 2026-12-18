import "server-only";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { estaActiva } from "@/lib/reglas/activacion";
import { hoyCdmx, utcAValorDatetimeLocal, utcAValorFecha } from "@/lib/fechas";
import type { TipoArchivo, UsoArchivo } from "@/lib/generated/prisma/enums";

// Consultas del administrador para crear, editar y listar invitaciones (HU-11, HU-12).

export async function opcionesClientes() {
  await requireAdmin();
  const clientes = await db.cliente.findMany({
    orderBy: { nombreCompleto: "asc" },
    select: { id: true, nombreCompleto: true, usuario: { select: { usuario: true, activo: true } } },
  });
  return clientes.map((cliente) => ({
    valor: cliente.id,
    etiqueta: `${cliente.nombreCompleto} (${cliente.usuario.usuario})${cliente.usuario.activo ? "" : " · desactivado"}`,
  }));
}

export async function listarInvitacionesAdmin() {
  await requireAdmin();
  const invitaciones = await db.invitacion.findMany({
    orderBy: { fechaEvento: "desc" },
    select: {
      id: true,
      slug: true,
      tipoEvento: true,
      festejados: true,
      fechaEvento: true,
      modoActivacion: true,
      desactivacionAutomaticaEn: true,
      cliente: { select: { id: true, nombreCompleto: true } },
    },
  });
  const ahora = new Date();
  return invitaciones.map((invitacion) => ({
    ...invitacion,
    activa: estaActiva(invitacion, ahora),
    /** Ya pasó su desactivación automática (evento + 10 días, 23:59 h CDMX). */
    vencida: ahora.getTime() > invitacion.desactivacionAutomaticaEn.getTime(),
  }));
}

export type InvitacionListada = Awaited<ReturnType<typeof listarInvitacionesAdmin>>[number];

export type ArchivoVista = {
  id: string;
  uso: UsoArchivo;
  tipo: TipoArchivo;
  urlSegura: string;
  formato: string;
  orden: number;
};

/** Valores iniciales del formulario (todo como texto en hora de CDMX). */
export type ValoresInvitacion = {
  invitacionId: string;
  clienteId: string;
  tipoEvento: string;
  festejados: string;
  frase: string;
  fechaEvento: string;
  fechaLimiteConfirmacion: string;
  fechaVenta: string;
  slug: string;
  colorPrincipal: string;
  colorSecundario: string;
  tipografiaTitulos: string;
  tipoPortada: string;
  secciones: Record<
    | "secCuentaRegresiva"
    | "secEvento"
    | "secCeremonia"
    | "secItinerario"
    | "secGaleria"
    | "secRegalos"
    | "secVestimenta"
    | "secConfirmacion"
    | "secComentarios",
    boolean
  >;
  eventoLugar: string;
  eventoDireccion: string;
  eventoMapsUrl: string;
  ceremoniaLugar: string;
  ceremoniaDireccion: string;
  ceremoniaMapsUrl: string;
  ceremoniaFechaHora: string;
  codigoVestimenta: string;
  datosTransferencia: string;
  visibilidadComentarios: string;
  itinerario: { nombre: string; fechaHora: string }[];
  regalos: { tienda: string; url: string }[];
};

/** Datos de una invitación para editarla; null si no existe. */
export async function obtenerInvitacionParaEditar(invitacionId: string) {
  await requireAdmin();
  const invitacion = await db.invitacion.findUnique({
    where: { id: invitacionId },
    include: {
      itinerario: { orderBy: { ordenCaptura: "asc" } },
      regalos: { orderBy: { orden: "asc" } },
      venta: { select: { fechaVenta: true } },
      archivos: {
        where: { uso: { in: ["PORTADA", "CARRUSEL", "MUSICA"] } },
        orderBy: { orden: "asc" },
        select: { id: true, uso: true, tipo: true, urlSegura: true, formato: true, orden: true },
      },
    },
  });
  if (!invitacion) return null;

  const valores: ValoresInvitacion = {
    invitacionId: invitacion.id,
    clienteId: invitacion.clienteId,
    tipoEvento: invitacion.tipoEvento,
    festejados: invitacion.festejados,
    frase: invitacion.frase ?? "",
    fechaEvento: utcAValorDatetimeLocal(invitacion.fechaEvento),
    fechaLimiteConfirmacion: utcAValorFecha(invitacion.fechaLimiteConfirmacion),
    fechaVenta: invitacion.venta ? utcAValorFecha(invitacion.venta.fechaVenta) : hoyCdmx(),
    slug: invitacion.slug,
    colorPrincipal: invitacion.colorPrincipal,
    colorSecundario: invitacion.colorSecundario,
    tipografiaTitulos: invitacion.tipografiaTitulos,
    tipoPortada: invitacion.tipoPortada,
    secciones: {
      secCuentaRegresiva: invitacion.secCuentaRegresiva,
      secEvento: invitacion.secEvento,
      secCeremonia: invitacion.secCeremonia,
      secItinerario: invitacion.secItinerario,
      secGaleria: invitacion.secGaleria,
      secRegalos: invitacion.secRegalos,
      secVestimenta: invitacion.secVestimenta,
      secConfirmacion: invitacion.secConfirmacion,
      secComentarios: invitacion.secComentarios,
    },
    eventoLugar: invitacion.eventoLugar ?? "",
    eventoDireccion: invitacion.eventoDireccion ?? "",
    eventoMapsUrl: invitacion.eventoMapsUrl ?? "",
    ceremoniaLugar: invitacion.ceremoniaLugar ?? "",
    ceremoniaDireccion: invitacion.ceremoniaDireccion ?? "",
    ceremoniaMapsUrl: invitacion.ceremoniaMapsUrl ?? "",
    ceremoniaFechaHora: invitacion.ceremoniaFechaHora ? utcAValorDatetimeLocal(invitacion.ceremoniaFechaHora) : "",
    codigoVestimenta: invitacion.codigoVestimenta ?? "",
    datosTransferencia: invitacion.datosTransferencia ?? "",
    visibilidadComentarios: invitacion.visibilidadComentarios,
    itinerario: invitacion.itinerario.map((momento) => ({
      nombre: momento.nombre,
      fechaHora: utcAValorDatetimeLocal(momento.fechaHora),
    })),
    regalos: invitacion.regalos.map((regalo) => ({ tienda: regalo.tienda, url: regalo.url })),
  };

  return {
    valores,
    activa: estaActiva(invitacion),
    archivos: {
      portada: invitacion.archivos.find((a) => a.uso === "PORTADA") ?? null,
      carrusel: invitacion.archivos.filter((a) => a.uso === "CARRUSEL"),
      musica: invitacion.archivos.find((a) => a.uso === "MUSICA") ?? null,
    } satisfies { portada: ArchivoVista | null; carrusel: ArchivoVista[]; musica: ArchivoVista | null },
  };
}
