"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { formatearMxn } from "@/lib/dinero";
import { cdmxLocalAUtc } from "@/lib/fechas";
import { excedeTotal } from "@/lib/reglas/pagos";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import {
  esquemaEditarPago,
  esquemaEliminarPago,
  esquemaPrecioVenta,
  esquemaRegistrarPago,
} from "@/lib/validacion/ventas";
import type { Prisma } from "@/lib/generated/prisma/client";

// Venta y pagos, solo administrador (HU-13, contracts/acciones.md, research R25). La venta nunca
// se elimina (RN-13); los pagos sí se editan y eliminan para corregir errores de captura.

const VENTA_NO_EXISTE = "Esa venta no existe.";
const PAGO_NO_EXISTE = "Ese pago no existe.";

function erroresDe(error: z.ZodError) {
  return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(error).fieldErrors);
}

/** Respuesta EXCEDE_TOTAL: la UI muestra la advertencia y, si el admin acepta, reenvía con confirmarExceso. */
function excede(precio: number, pagadoResultante: number) {
  return fallo(
    `Con este pago lo pagado (${formatearMxn(pagadoResultante)}) supera el total de la venta (${formatearMxn(precio)}).`,
    undefined,
    { codigo: "EXCEDE_TOTAL", precio, pagadoResultante },
  );
}

/** Bloquea la venta y devuelve su precio y lo pagado (dos capturas simultáneas no se pisan). */
async function ventaBloqueada(tx: Prisma.TransactionClient, ventaId: string) {
  const [venta] = await tx.$queryRaw<{ precioCentavos: number }[]>`
    SELECT "precioCentavos" FROM "Venta" WHERE id = ${ventaId} FOR UPDATE`;
  if (!venta) return null;
  const suma = await tx.pago.aggregate({ where: { ventaId }, _sum: { montoCentavos: true } });
  return { precio: venta.precioCentavos, pagado: suma._sum.montoCentavos ?? 0 };
}

export async function ajustarPrecioVenta(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaPrecioVenta.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);

  try {
    await requireAdmin();
    const { count } = await db.venta.updateMany({
      where: { id: datos.data.ventaId },
      data: { precioCentavos: datos.data.precio },
    });
    if (count === 0) return fallo(VENTA_NO_EXISTE);
    refresh();
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

export async function registrarPago(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaRegistrarPago.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);
  const { ventaId, fecha, monto, metodo, nota, confirmarExceso } = datos.data;

  try {
    await requireAdmin();
    const resultado = await db.$transaction(async (tx): Promise<Resultado> => {
      const venta = await ventaBloqueada(tx, ventaId);
      if (!venta) return fallo(VENTA_NO_EXISTE);
      if (!confirmarExceso && excedeTotal({ ...venta, montoNuevo: monto })) {
        return excede(venta.precio, venta.pagado + monto);
      }
      await tx.pago.create({
        data: { ventaId, fecha: cdmxLocalAUtc(fecha), montoCentavos: monto, metodo, nota },
      });
      return exito();
    });
    if (resultado.ok) refresh();
    return resultado;
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

export async function editarPago(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaEditarPago.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);
  const { pagoId, fecha, monto, metodo, nota, confirmarExceso } = datos.data;

  try {
    await requireAdmin();
    const resultado = await db.$transaction(async (tx): Promise<Resultado> => {
      const pago = await tx.pago.findUnique({ where: { id: pagoId }, select: { ventaId: true } });
      if (!pago) return fallo(PAGO_NO_EXISTE);
      const venta = await ventaBloqueada(tx, pago.ventaId);
      if (!venta) return fallo(VENTA_NO_EXISTE);
      // Se relee el monto anterior ya con la venta bloqueada.
      const anterior = await tx.pago.findUniqueOrThrow({ where: { id: pagoId }, select: { montoCentavos: true } });
      if (!confirmarExceso && excedeTotal({ ...venta, montoAnterior: anterior.montoCentavos, montoNuevo: monto })) {
        return excede(venta.precio, venta.pagado - anterior.montoCentavos + monto);
      }
      await tx.pago.update({
        where: { id: pagoId },
        data: { fecha: cdmxLocalAUtc(fecha), montoCentavos: monto, metodo, nota },
      });
      return exito();
    });
    if (resultado.ok) refresh();
    return resultado;
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

/** La UI pide confirmación antes. La venta permanece. */
export async function eliminarPago(entrada: { pagoId: string }): Promise<Resultado> {
  const datos = esquemaEliminarPago.safeParse(entrada);
  if (!datos.success) return erroresDe(datos.error);

  try {
    await requireAdmin();
    const { count } = await db.pago.deleteMany({ where: { id: datos.data.pagoId } });
    if (count === 0) return fallo(PAGO_NO_EXISTE);
    refresh();
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
