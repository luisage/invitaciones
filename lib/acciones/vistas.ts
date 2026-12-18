"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { getSesion } from "@/lib/auth/dal";
import { esProduccion } from "@/lib/entorno";
import { PATRON_TOKEN } from "@/lib/tokens";
import { registrarVistaEnBd } from "@/lib/vistas";

// Vista de un link personalizado (HU-34, research R8, contracts/acciones.md). Se llama desde el
// navegador al montar la invitación, así los bots que solo descargan el HTML (vista previa de
// WhatsApp) no cuentan. No responde nada visible.

const NOMBRE_COOKIE_VISITANTE = "vid";
const PATRON_VISITANTE = /^[0-9a-f-]{36}$/;
const UN_ANIO_S = 365 * 24 * 60 * 60;

const esquema = z.object({ token: z.string().regex(PATRON_TOKEN) });

export async function registrarVista(entrada: { token: string }): Promise<void> {
  const datos = esquema.safeParse(entrada);
  if (!datos.success) return;

  // Las aperturas del cliente o del administrador con sesión no cuentan.
  if (await getSesion()) return;

  // Id anónimo del visitante: aproxima "la misma persona" para descartar recargas.
  const almacen = await cookies();
  let visitanteId = almacen.get(NOMBRE_COOKIE_VISITANTE)?.value;
  if (!visitanteId || !PATRON_VISITANTE.test(visitanteId)) {
    visitanteId = randomUUID();
    almacen.set(NOMBRE_COOKIE_VISITANTE, visitanteId, {
      httpOnly: true,
      secure: esProduccion,
      sameSite: "lax",
      path: "/",
      maxAge: UN_ANIO_S,
    });
  }

  await registrarVistaEnBd(datos.data.token, visitanteId);
}
