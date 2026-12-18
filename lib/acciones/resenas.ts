"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAccesoInvitacion, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { esquemaResena } from "@/lib/validacion/resenas";
import { Prisma } from "@/lib/generated/prisma/client";

// Reseña del servicio (HU-27, contracts/acciones.md): una por invitación; nace PENDIENTE y solo
// aparece en la página pública cuando el administrador la publica (HU-15). Cliente dueño o ADMIN
// (HU-16); con la invitación inactiva el cliente solo consulta (HU-12).

const YA_EXISTE = "Ya dejaste una reseña para esta invitación. ¡Gracias!";

export async function guardarResena(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaResena.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  try {
    await requireAccesoInvitacion(datos.data.invitacionId, { escritura: true });
    if (await db.resena.findUnique({ where: { invitacionId: datos.data.invitacionId }, select: { id: true } })) {
      return fallo(YA_EXISTE);
    }
    await db.resena.create({ data: { ...datos.data, estado: "PENDIENTE" } });
    refresh();
    return exito();
  } catch (error) {
    // Dos envíos simultáneos: el índice único de invitacionId deja pasar solo uno.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fallo(YA_EXISTE);
    return resultadoDeErrorAcceso(error);
  }
}
