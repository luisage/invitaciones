import { obtenerVistaPrevia } from "@/lib/consultas/invitacion-publica";

// GET /i/[slug]/acceso: ¿la sesión actual puede ver la vista previa? (HU-35). Lo usa proxy.ts
// antes de mostrar la vista previa, para responder un 404 con código HTTP real cuando no hay
// permiso (la página se transmite por partes y ya no podría cambiar su código). Misma regla que
// la página: cliente dueño o administrador. No revela nada más que la propia vista previa.

export async function GET(_peticion: Request, contexto: RouteContext<"/i/[slug]/acceso">) {
  const { slug } = await contexto.params;
  const permitido = (await obtenerVistaPrevia(slug)) !== null;
  return new Response(null, {
    status: permitido ? 204 : 404,
    headers: { "Cache-Control": "private, no-store" },
  });
}
