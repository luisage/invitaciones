import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { requireAccesoInvitacion } from "@/lib/auth/dal";
import { formatearDiaCortoYHora } from "@/lib/fechas";
import { MAX_PASES_INVITACION } from "@/lib/reglas/pases";
import { cumpleFiltro, FILTROS, textoConfirmacion, type Filtro } from "@/lib/reglas/seguimiento";
import { enlaceWhatsapp, linkPersonalizado, mensajeInvitacion } from "@/lib/whatsapp";
import type { EstadoComentario } from "@/lib/generated/prisma/enums";

// Lista de invitados con su seguimiento (HU-21, HU-23, HU-24): envío, vistas, confirmación y
// comentario, con los filtros de HU-24. La usan la página de invitados y la exportación a Excel.
// Verifica el acceso en la DAL antes de leer (RN-08).

/** Origen del sitio de la petición actual (para armar los links personalizados). */
async function origenDePeticion(): Promise<string> {
  const cabeceras = await headers();
  const host = cabeceras.get("x-forwarded-host") ?? cabeceras.get("host") ?? "localhost:3000";
  const protocolo =
    cabeceras.get("x-forwarded-proto") ?? (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? "http" : "https");
  return `${protocolo}://${host}`;
}

export const ETIQUETA_ESTADO_COMENTARIO: Record<EstadoComentario, string> = {
  PENDIENTE: "Pendiente",
  APROBADO: "Aprobado",
  OCULTO: "Oculto",
};

export async function obtenerSeguimiento(invitacionId: string, filtro: Filtro | null) {
  const { sesion, invitacion } = await requireAccesoInvitacion(invitacionId);
  const [datos, origen] = await Promise.all([
    db.invitacion.findUniqueOrThrow({
      where: { id: invitacionId },
      select: {
        slug: true,
        festejados: true,
        visibilidadComentarios: true,
        invitados: {
          orderBy: { creadoEn: "asc" },
          select: {
            id: true,
            nombre: true,
            pases: true,
            telefono: true,
            notas: true,
            token: true,
            enviado: true,
            numeroEnvios: true,
            ultimoEnvioEn: true,
            vistasTotales: true,
            ultimaVistaEn: true,
            confirmacion: {
              select: { asiste: true, pasesConfirmados: true, comentario: true, estadoComentario: true },
            },
          },
        },
      },
    }),
    origenDePeticion(),
  ]);

  const comentariosPublicos = datos.visibilidadComentarios === "PUBLICOS";
  const todos = datos.invitados.map(({ token, confirmacion, ultimoEnvioEn, ultimaVistaEn, ...invitado }) => {
    const link = linkPersonalizado(origen, datos.slug, token);
    return {
      ...invitado,
      link,
      enlaceWhatsapp: enlaceWhatsapp(
        invitado.telefono,
        mensajeInvitacion({ nombre: invitado.nombre, festejados: datos.festejados, link }),
      ),
      ultimoEnvio: ultimoEnvioEn ? formatearDiaCortoYHora(ultimoEnvioEn) : null,
      ultimaVista: ultimaVistaEn ? formatearDiaCortoYHora(ultimaVistaEn) : null,
      confirmacion: confirmacion ? { asiste: confirmacion.asiste, pasesConfirmados: confirmacion.pasesConfirmados } : null,
      textoConfirmacion: textoConfirmacion({ confirmacion }),
      /** Pases que ya confirmó (si asiste): mínimo permitido al editar (RN-05). */
      pasesConfirmados: confirmacion?.asiste ? confirmacion.pasesConfirmados : 0,
      comentario: confirmacion?.comentario ?? null,
      // El estado solo tiene sentido con visibilidad pública (contracts/excel.md).
      estadoComentario:
        comentariosPublicos && confirmacion?.estadoComentario ? ETIQUETA_ESTADO_COMENTARIO[confirmacion.estadoComentario] : null,
    };
  });

  const pasesAsignados = todos.reduce((suma, invitado) => suma + invitado.pases, 0);
  const conteos = Object.fromEntries(
    FILTROS.map((f) => [f, todos.filter((invitado) => cumpleFiltro(invitado, f)).length]),
  ) as Record<Filtro, number>;

  return {
    invitacionId,
    slug: datos.slug,
    comentariosPublicos,
    soloLectura: sesion.rol === "CLIENTE" && !invitacion.activa,
    pasesAsignados,
    pasesDisponibles: Math.max(0, MAX_PASES_INVITACION - pasesAsignados),
    total: todos.length,
    conteos,
    filtro,
    invitados: todos.filter((invitado) => cumpleFiltro(invitado, filtro)),
  };
}

export type Seguimiento = Awaited<ReturnType<typeof obtenerSeguimiento>>;
export type InvitadoDelPanel = Seguimiento["invitados"][number];
