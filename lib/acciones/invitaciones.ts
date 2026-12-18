"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { cdmxLocalAUtc, claveDiaCdmx, diaCdmxAUtc, fechaDesactivacionAutomatica } from "@/lib/fechas";
import { estaActiva, modoAlActivar, modoAlDesactivar } from "@/lib/reglas/activacion";
import { validarFechasInvitacion } from "@/lib/reglas/fechas-invitacion";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { sugerirSlugLibre } from "@/lib/slug";
import { id } from "@/lib/validacion/comunes";
import { esquemaInvitacion, fechasDe, type DatosInvitacion } from "@/lib/validacion/invitacion";
import type { ModoActivacion } from "@/lib/generated/prisma/enums";
import { Prisma } from "@/lib/generated/prisma/client";

// Crear y editar invitaciones, solo administrador (HU-11, HU-13, RN-04, RN-13, RN-15).
// No existe acción para eliminar invitaciones (RN-13).

const SLUG_OCUPADO = "Ese slug ya está en uso por otra invitación.";

export type InvitacionGuardada = { id: string; urlVistaPrevia: string };

/** Columnas de Invitacion a partir de los datos validados (sin fechas de venta ni listas). */
function columnasInvitacion(datos: DatosInvitacion) {
  const fechaEvento = cdmxLocalAUtc(datos.fechaEvento);
  return {
    clienteId: datos.clienteId,
    tipoEvento: datos.tipoEvento,
    festejados: datos.festejados,
    frase: datos.frase,
    fechaEvento,
    fechaLimiteConfirmacion: diaCdmxAUtc(datos.fechaLimiteConfirmacion),
    slug: datos.slug,
    colorPrincipal: datos.colorPrincipal,
    colorSecundario: datos.colorSecundario,
    tipografiaTitulos: datos.tipografiaTitulos,
    tipoPortada: datos.tipoPortada,
    secCuentaRegresiva: datos.secCuentaRegresiva,
    secEvento: datos.secEvento,
    secCeremonia: datos.secCeremonia,
    secItinerario: datos.secItinerario,
    secGaleria: datos.secGaleria,
    secRegalos: datos.secRegalos,
    secVestimenta: datos.secVestimenta,
    secConfirmacion: datos.secConfirmacion,
    secComentarios: datos.secComentarios,
    eventoLugar: datos.eventoLugar,
    eventoDireccion: datos.eventoDireccion,
    eventoMapsUrl: datos.eventoMapsUrl,
    ceremoniaLugar: datos.ceremoniaLugar,
    ceremoniaDireccion: datos.ceremoniaDireccion,
    ceremoniaMapsUrl: datos.ceremoniaMapsUrl,
    ceremoniaFechaHora: datos.ceremoniaFechaHora ? cdmxLocalAUtc(datos.ceremoniaFechaHora) : null,
    codigoVestimenta: datos.codigoVestimenta,
    datosTransferencia: datos.datosTransferencia,
    // Cambiar la visibilidad NO toca Confirmacion.estadoComentario (HU-11, escenario 12).
    visibilidadComentarios: datos.visibilidadComentarios,
    // Se recalcula siempre desde la fecha del evento (research R6).
    desactivacionAutomaticaEn: fechaDesactivacionAutomatica(fechaEvento),
  };
}

/** Itinerario con ordenCaptura = posición recibida; regalos con su orden. */
function listas(datos: DatosInvitacion) {
  return {
    itinerario: datos.itinerario.map((momento, indice) => ({
      nombre: momento.nombre,
      fechaHora: cdmxLocalAUtc(momento.fechaHora),
      ordenCaptura: indice,
    })),
    regalos: datos.regalos.map((regalo, indice) => ({ tienda: regalo.tienda, url: regalo.url, orden: indice })),
  };
}

function esSlugRepetido(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    JSON.stringify(error.meta ?? {}).includes("slug")
  );
}

export async function guardarInvitacion(
  _anterior: Resultado<InvitacionGuardada> | null,
  formulario: FormData,
): Promise<Resultado<InvitacionGuardada>> {
  const validacion = esquemaInvitacion.safeParse(Object.fromEntries(formulario));
  if (!validacion.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(validacion.error).fieldErrors);
  const datos = validacion.data;
  let creadaId: string | null = null;

  try {
    await requireAdmin();

    if (!(await db.cliente.findUnique({ where: { id: datos.clienteId }, select: { id: true } }))) {
      return fallo(MENSAJE_REVISA_CAMPOS, { clienteId: ["Elige un cliente válido."] });
    }

    // Reglas de fechas contra lo GUARDADO en la BD (no contra lo que diga el formulario).
    const guardada = datos.invitacionId
      ? await db.invitacion.findUnique({
          where: { id: datos.invitacionId },
          select: { id: true, fechaEvento: true, fechaLimiteConfirmacion: true },
        })
      : null;
    if (datos.invitacionId && !guardada) return fallo("Esa invitación no existe.");

    const erroresFechas = validarFechasInvitacion(
      fechasDe(datos),
      guardada
        ? {
            fechaEvento: guardada.fechaEvento,
            fechaLimiteConfirmacion: claveDiaCdmx(guardada.fechaLimiteConfirmacion),
          }
        : null,
    );
    if (Object.keys(erroresFechas).length > 0) return fallo(MENSAJE_REVISA_CAMPOS, erroresFechas);

    const columnas = columnasInvitacion(datos);
    const { itinerario, regalos } = listas(datos);
    const fechaVenta = diaCdmxAUtc(datos.fechaVenta);

    if (guardada) {
      await db.$transaction([
        db.invitacion.update({ where: { id: guardada.id }, data: columnas }),
        db.momentoItinerario.deleteMany({ where: { invitacionId: guardada.id } }),
        db.momentoItinerario.createMany({ data: itinerario.map((m) => ({ ...m, invitacionId: guardada.id })) }),
        db.regaloLink.deleteMany({ where: { invitacionId: guardada.id } }),
        db.regaloLink.createMany({ data: regalos.map((r) => ({ ...r, invitacionId: guardada.id })) }),
        // La fecha de venta se edita en este formulario (HU-13).
        db.venta.update({ where: { invitacionId: guardada.id }, data: { fechaVenta } }),
      ]);
      refresh();
      return exito({ id: guardada.id, urlVistaPrevia: `/i/${columnas.slug}` });
    }

    // Al crear: la venta nace con el precio base vigente (HU-13).
    const ajustes = await db.ajustes.findUnique({ where: { id: 1 }, select: { precioBaseCentavos: true } });
    const creada = await db.invitacion.create({
      data: {
        ...columnas,
        itinerario: { create: itinerario },
        regalos: { create: regalos },
        venta: { create: { precioCentavos: ajustes?.precioBaseCentavos ?? 0, fechaVenta } },
      },
      select: { id: true },
    });
    creadaId = creada.id;
  } catch (error) {
    if (esSlugRepetido(error)) return fallo(MENSAJE_REVISA_CAMPOS, { slug: [SLUG_OCUPADO] });
    return resultadoDeErrorAcceso(error);
  }
  // Tras crear se abre la edición: ahí ya se pueden subir portada, carrusel y música.
  redirect(`/admin/invitaciones/${creadaId}?creada=1`);
}

const esquemaSugerir = z.object({ festejados: z.string().max(120), invitacionId: z.string().nullish() });

/** Slug libre a partir de los festejados (ignora el de la propia invitación al editar). */
export async function sugerirSlug(entrada: z.input<typeof esquemaSugerir>): Promise<Resultado<string>> {
  const datos = esquemaSugerir.safeParse(entrada);
  if (!datos.success) return fallo("Escribe los nombres de los festejados.");
  try {
    await requireAdmin();
    const slug = await sugerirSlugLibre(datos.data.festejados, async (candidato) => {
      const existente = await db.invitacion.findUnique({ where: { slug: candidato }, select: { id: true } });
      return existente !== null && existente.id !== datos.data.invitacionId;
    });
    return exito(slug);
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

// ─── Activar / desactivar (HU-12, RN-07, RN-13) ─────────────────────────────
// Transiciones de data-model.md → Invitacion.modoActivacion. Es la única forma de retirar una
// invitación: nunca se elimina y su venta permanece.

const esquemaActivacion = z.object({ invitacionId: id });

export type EstadoActivacion = { activa: boolean; modoActivacion: ModoActivacion };

async function cambiarActivacion(
  entrada: z.input<typeof esquemaActivacion>,
  activar: boolean,
): Promise<Resultado<EstadoActivacion>> {
  const datos = esquemaActivacion.safeParse(entrada);
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  try {
    await requireAdmin();
    const invitacion = await db.invitacion.findUnique({
      where: { id: datos.data.invitacionId },
      select: { desactivacionAutomaticaEn: true },
    });
    if (!invitacion) return fallo("Esa invitación no existe.");
    const ahora = new Date();
    // Activar una vencida → ACTIVA_MANUAL (sigue activa hasta que el admin la desactive);
    // una no vencida vuelve a AUTOMATICO (se desactivará sola 10 días después del evento).
    const modoActivacion = activar ? modoAlActivar(invitacion, ahora) : modoAlDesactivar();
    await db.invitacion.update({ where: { id: datos.data.invitacionId }, data: { modoActivacion } });
    refresh();
    return exito({ modoActivacion, activa: estaActiva({ ...invitacion, modoActivacion }, ahora) });
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

export async function activarInvitacion(entrada: { invitacionId: string }): Promise<Resultado<EstadoActivacion>> {
  return cambiarActivacion(entrada, true);
}

export async function desactivarInvitacion(entrada: { invitacionId: string }): Promise<Resultado<EstadoActivacion>> {
  return cambiarActivacion(entrada, false);
}
