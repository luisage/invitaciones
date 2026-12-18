import { db } from "@/lib/db";
import { PATRON_TOKEN } from "@/lib/tokens";

// ¿Existe el link personalizado `/i/{slug}/{token}`? Lo usa proxy.ts para responder un 404 con
// código HTTP real antes de que la página empiece a transmitirse (contracts/rutas.md). Un token
// de otra invitación cuenta como inexistente.

export async function existeLinkPersonalizado(slug: string, token: string): Promise<boolean> {
  if (!PATRON_TOKEN.test(token)) return false;
  const invitado = await db.invitado.findUnique({
    where: { token },
    select: { invitacion: { select: { slug: true } } },
  });
  return invitado?.invitacion.slug === slug;
}
