"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAccesoInvitacion, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { guardarInvitadoEnBd, INVITADO_NO_EXISTE } from "@/lib/invitados";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import {
  esquemaEliminarInvitado,
  esquemaInvitado,
  esquemaMarcarEnviado,
} from "@/lib/validacion/invitados";

// Invitados del panel (HU-21, HU-23, contracts/acciones.md). CLIENTE dueño o ADMIN; con la
// invitación inactiva el CLIENTE queda en solo lectura (HU-12).

function erroresDe(error: z.ZodError) {
  return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(error).fieldErrors);
}

/** Invitación del invitado, para verificar el acceso antes de tocarlo. */
async function invitacionDelInvitado(invitadoId: string): Promise<string | null> {
  const invitado = await db.invitado.findUnique({ where: { id: invitadoId }, select: { invitacionId: true } });
  return invitado?.invitacionId ?? null;
}

export async function guardarInvitado(
  _anterior: Resultado<{ id: string }> | null,
  formulario: FormData,
): Promise<Resultado<{ id: string }>> {
  const datos = esquemaInvitado.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);

  try {
    await requireAccesoInvitacion(datos.data.invitacionId, { escritura: true });
    const resultado = await guardarInvitadoEnBd(datos.data);
    if (resultado.ok) refresh();
    return resultado;
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

/** La UI pide confirmación antes. Se borran también su confirmación (con comentario) y vistas. */
export async function eliminarInvitado(entrada: { invitadoId: string }): Promise<Resultado> {
  const datos = esquemaEliminarInvitado.safeParse(entrada);
  if (!datos.success) return erroresDe(datos.error);

  try {
    const invitacionId = await invitacionDelInvitado(datos.data.invitadoId);
    if (!invitacionId) return fallo(INVITADO_NO_EXISTE);
    await requireAccesoInvitacion(invitacionId, { escritura: true });
    // Confirmacion y Vista caen en cascada (data-model.md).
    await db.invitado.deleteMany({ where: { id: datos.data.invitadoId, invitacionId } });
    refresh();
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

export type EstadoEnvio = { enviado: boolean; numeroEnvios: number; ultimoEnvioEn: string | null };

/** "Enviar por WhatsApp" o "Copiar link": se puede enviar las veces que se quiera (HU-23). */
export async function marcarEnviado(entrada: {
  invitadoId: string;
  medio: "WHATSAPP" | "COPIAR";
}): Promise<Resultado<EstadoEnvio>> {
  const datos = esquemaMarcarEnviado.safeParse(entrada);
  if (!datos.success) return erroresDe(datos.error);

  try {
    const invitacionId = await invitacionDelInvitado(datos.data.invitadoId);
    if (!invitacionId) return fallo(INVITADO_NO_EXISTE);
    await requireAccesoInvitacion(invitacionId, { escritura: true });
    const actualizado = await db.invitado.update({
      where: { id: datos.data.invitadoId },
      data: { enviado: true, ultimoEnvioEn: new Date(), numeroEnvios: { increment: 1 } },
      select: { enviado: true, numeroEnvios: true, ultimoEnvioEn: true },
    });
    refresh();
    return exito({
      enviado: actualizado.enviado,
      numeroEnvios: actualizado.numeroEnvios,
      ultimoEnvioEn: actualizado.ultimoEnvioEn?.toISOString() ?? null,
    });
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
