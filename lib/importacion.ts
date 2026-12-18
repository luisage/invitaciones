import { db } from "@/lib/db";
import { leerArchivo, mensajeSobran, validarFilas, type ResultadoVistaPrevia } from "@/lib/excel/importar";
import { fallo, exito, type Resultado } from "@/lib/resultado";
import { generarToken } from "@/lib/tokens";
import type { Prisma } from "@/lib/generated/prisma/client";

// Importación de invitados contra la BD (HU-22, RN-12). La usan las Server Actions después de
// verificar el acceso; separada para probarla sin cookies (tests/integracion/importacion.test.ts).

async function estadoActual(tx: Prisma.TransactionClient | typeof db, invitacionId: string) {
  const invitados = await tx.invitado.findMany({ where: { invitacionId }, select: { nombreNormalizado: true, pases: true } });
  return {
    nombresExistentes: new Set(invitados.map((invitado) => invitado.nombreNormalizado)),
    pasesActuales: invitados.reduce((suma, invitado) => suma + invitado.pases, 0),
  };
}

/** Vista previa: no escribe nada. */
export async function previsualizarEnBd(
  invitacionId: string,
  bytes: Uint8Array,
  nombreArchivo: string,
): Promise<ResultadoVistaPrevia> {
  const archivo = await leerArchivo(bytes, nombreArchivo);
  if (!archivo.ok) return archivo;
  return validarFilas(archivo.filas, await estadoActual(db, invitacionId));
}

/**
 * Relee el archivo y revalida todo dentro de una transacción que bloquea la invitación. Si
 * Σ actual + Σ de TODAS las filas válidas > 300, no importa nada (omitir duplicados no reduce el
 * cálculo). Importa las válidas, salvo los duplicados que el cliente decidió omitir.
 */
export async function importarEnBd(
  invitacionId: string,
  bytes: Uint8Array,
  nombreArchivo: string,
  filasOmitidas: Set<number>,
): Promise<Resultado<{ importados: number }>> {
  const archivo = await leerArchivo(bytes, nombreArchivo);
  if (!archivo.ok) return fallo(archivo.errorGeneral);

  return db.$transaction(async (tx): Promise<Resultado<{ importados: number }>> => {
    const bloqueada = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Invitacion" WHERE id = ${invitacionId} FOR UPDATE`;
    if (bloqueada.length === 0) return fallo("Esa invitación no existe.");

    const revision = validarFilas(archivo.filas, await estadoActual(tx, invitacionId));
    if (revision.sobran !== undefined) {
      return fallo(mensajeSobran(revision.sobran), undefined, { codigo: "LIMITE_PASES", sobran: revision.sobran });
    }
    const aImportar = revision.validas.filter((fila) => !(fila.duplicado && filasOmitidas.has(fila.fila)));
    if (aImportar.length === 0) return fallo("No hay invitados para importar.");

    // Cada invitado importado recibe su link personalizado (RN-10).
    await tx.invitado.createMany({
      data: aImportar.map((fila) => ({
        invitacionId,
        nombre: fila.nombre,
        nombreNormalizado: fila.nombreNormalizado,
        pases: fila.pases,
        telefono: fila.telefono,
        notas: fila.notas,
        token: generarToken(),
      })),
    });
    return exito({ importados: aImportar.length });
  });
}
