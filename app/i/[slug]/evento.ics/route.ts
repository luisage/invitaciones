import { generarIcs } from "@/lib/calendario";
import { obtenerDatosCalendario } from "@/lib/consultas/invitacion-publica";
import { tituloEvento } from "@/lib/etiquetas";

// GET /i/[slug]/evento.ics (research R11, contracts/rutas.md): público mientras la invitación
// esté activa. Solo la fiesta (`fechaEvento`) en UTC, con la zona de CDMX como referencia.

export async function GET(_peticion: Request, contexto: RouteContext<"/i/[slug]/evento.ics">) {
  const { slug } = await contexto.params;
  const datos = await obtenerDatosCalendario(slug);
  if (!datos) {
    return new Response("Esta invitación no existe o fue retirada.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const lugar = datos.secEvento && datos.eventoLugar ? [datos.eventoLugar, datos.eventoDireccion].filter(Boolean).join(", ") : null;
  const ics = generarIcs({
    uid: datos.slug,
    titulo: tituloEvento(datos.tipoEvento, datos.festejados),
    inicio: datos.fechaEvento,
    lugar,
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="evento.ics"',
      "Cache-Control": "no-store",
    },
  });
}
