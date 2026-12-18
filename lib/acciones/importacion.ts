"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireAccesoInvitacion, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import type { ResultadoVistaPrevia } from "@/lib/excel/importar";
import { LIMITE_BYTES_IMPORTACION } from "@/lib/excel/limites";
import { importarEnBd, previsualizarEnBd } from "@/lib/importacion";
import { exito, fallo, type Resultado } from "@/lib/resultado";
import { id } from "@/lib/validacion/comunes";

// Importar invitados desde Excel (HU-22, contracts/acciones.md y excel.md). CLIENTE dueño o
// ADMIN; con la invitación inactiva el cliente no puede importar (HU-12). El archivo se envía en
// la vista previa y se vuelve a enviar (y a leer) al confirmar.

const esquemaArchivo = z.object({
  invitacionId: id,
  archivo: z
    .instanceof(File, { error: "Elige un archivo .xlsx." })
    .refine((archivo) => archivo.size > 0, { error: "Elige un archivo .xlsx." })
    .refine((archivo) => archivo.size <= LIMITE_BYTES_IMPORTACION, { error: "El archivo pesa más de 2 MB." }),
});

function leerFormulario(formulario: FormData) {
  return esquemaArchivo.safeParse({ invitacionId: formulario.get("invitacionId"), archivo: formulario.get("archivo") });
}

export async function previsualizarImportacion(formulario: FormData): Promise<Resultado<ResultadoVistaPrevia>> {
  const datos = leerFormulario(formulario);
  if (!datos.success) return fallo(z.flattenError(datos.error).fieldErrors.archivo?.[0] ?? "Elige un archivo .xlsx.");

  try {
    await requireAccesoInvitacion(datos.data.invitacionId, { escritura: true });
    const { archivo, invitacionId } = datos.data;
    return exito(await previsualizarEnBd(invitacionId, new Uint8Array(await archivo.arrayBuffer()), archivo.name));
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

export async function confirmarImportacion(formulario: FormData): Promise<Resultado<{ importados: number }>> {
  const datos = leerFormulario(formulario);
  if (!datos.success) return fallo(z.flattenError(datos.error).fieldErrors.archivo?.[0] ?? "Elige un archivo .xlsx.");
  // Filas duplicadas que el cliente decidió omitir.
  const omitidas = new Set(
    formulario
      .getAll("omitir")
      .map(Number)
      .filter((fila) => Number.isInteger(fila) && fila > 1),
  );

  try {
    await requireAccesoInvitacion(datos.data.invitacionId, { escritura: true });
    const { archivo, invitacionId } = datos.data;
    const resultado = await importarEnBd(invitacionId, new Uint8Array(await archivo.arrayBuffer()), archivo.name, omitidas);
    if (resultado.ok) refresh();
    return resultado;
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
