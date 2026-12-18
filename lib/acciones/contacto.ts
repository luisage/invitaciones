"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { consumirEnvio, ipDePeticion } from "@/lib/limite-envios";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { esquemaContacto } from "@/lib/validacion/contacto";

// Formulario de contacto de la página pública (HU-01, contracts/acciones.md). Público, con
// límite de 5 envíos por hora por IP (research R9) y campo trampa contra bots.

export async function enviarContacto(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaContacto.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  const { sitio, ...mensaje } = datos.data;
  // Campo trampa lleno → se responde como si todo saliera bien, sin guardar nada.
  if (sitio) return exito();

  const limite = await consumirEnvio("contacto", { ip: await ipDePeticion() });
  if (!limite.permitido) {
    return fallo("Enviaste varios mensajes en poco tiempo. Intenta más tarde o escríbenos por WhatsApp.", undefined, {
      codigo: "LIMITE_ENVIOS",
    });
  }

  await db.mensajeContacto.create({ data: mensaje });
  return exito();
}
