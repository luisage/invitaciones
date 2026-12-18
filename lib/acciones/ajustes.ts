"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { esquemaPrecioBase } from "@/lib/validacion/ventas";

// Ajustes generales, solo administrador. Precio base (HU-13): lo toman las ventas de las
// invitaciones que se creen después; las ventas existentes no cambian.

export async function guardarPrecioBase(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaPrecioBase.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  try {
    await requireAdmin();
    await db.ajustes.upsert({
      where: { id: 1 },
      create: { id: 1, precioBaseCentavos: datos.data.precio },
      update: { precioBaseCentavos: datos.data.precio },
    });
    refresh();
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
