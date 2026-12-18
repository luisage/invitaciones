"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { registrarConfirmacion, type ResumenConfirmacion } from "@/lib/confirmaciones";
import { consumirEnvio, ipDePeticion } from "@/lib/limite-envios";
import { fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { esquemaConfirmacion } from "@/lib/validacion/confirmacion";

// Confirmación del invitado desde su link personalizado (HU-32, contracts/acciones.md). Acceso
// por token, sin sesión. Límite: 20 envíos por hora por token (research R9).

export async function confirmarAsistencia(
  _anterior: Resultado<ResumenConfirmacion> | null,
  formulario: FormData,
): Promise<Resultado<ResumenConfirmacion>> {
  const datos = esquemaConfirmacion().safeParse(Object.fromEntries(formulario));
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  const limite = await consumirEnvio("confirmacion", { ip: await ipDePeticion(), token: datos.data.token });
  if (!limite.permitido) {
    return fallo("Hiciste muchos cambios en poco tiempo. Intenta de nuevo en una hora.", undefined, {
      codigo: "LIMITE_ENVIOS",
    });
  }

  const resultado = await registrarConfirmacion(datos.data);
  if (resultado.ok) refresh();
  return resultado;
}
