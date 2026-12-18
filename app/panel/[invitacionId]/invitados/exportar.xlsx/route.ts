import { ErrorAcceso } from "@/lib/auth/dal";
import { obtenerSeguimiento } from "@/lib/consultas/seguimiento";
import { generarExcelSeguimiento } from "@/lib/excel/exportar";
import { leerFiltro } from "@/lib/reglas/seguimiento";

// GET /panel/[invitacionId]/invitados/exportar.xlsx?filtro= (HU-24, contracts/rutas.md): lista de
// seguimiento filtrada en Excel. Cliente dueño o administrador; también con la invitación
// inactiva (solo lectura). Sin sesión → 401; ajena o inexistente → 404.

export async function GET(peticion: Request, contexto: RouteContext<"/panel/[invitacionId]/invitados/exportar.xlsx">) {
  const { invitacionId } = await contexto.params;
  const filtro = leerFiltro(new URL(peticion.url).searchParams.get("filtro"));

  let seguimiento;
  try {
    seguimiento = await obtenerSeguimiento(invitacionId, filtro);
  } catch (error) {
    if (error instanceof ErrorAcceso) {
      const estado = error.codigo === "NO_AUTENTICADO" ? 401 : 404;
      return new Response(error.message, { status: estado, headers: { "Cache-Control": "private, no-store" } });
    }
    throw error;
  }

  const archivo = await generarExcelSeguimiento(seguimiento.invitados, {
    comentariosPublicos: seguimiento.comentariosPublicos,
  });
  const nombre = `seguimiento-${seguimiento.slug}${filtro ? `-${filtro}` : ""}.xlsx`;

  return new Response(new Uint8Array(archivo), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
