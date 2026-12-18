import { ErrorAcceso, requireAccesoInvitacion } from "@/lib/auth/dal";
import { generarPlantilla } from "@/lib/excel/importar";

// GET /panel/[invitacionId]/invitados/plantilla.xlsx (HU-22, contracts/rutas.md): plantilla con
// los encabezados Nombre, Pases, Teléfono y Notas. Cliente dueño o administrador.
// Sin sesión → 401; ajena o inexistente → 404.

export async function GET(_peticion: Request, contexto: RouteContext<"/panel/[invitacionId]/invitados/plantilla.xlsx">) {
  const { invitacionId } = await contexto.params;
  try {
    await requireAccesoInvitacion(invitacionId);
  } catch (error) {
    if (error instanceof ErrorAcceso) {
      const estado = error.codigo === "NO_AUTENTICADO" ? 401 : 404;
      return new Response(error.message, { status: estado, headers: { "Cache-Control": "private, no-store" } });
    }
    throw error;
  }

  return new Response(new Uint8Array(await generarPlantilla()), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="plantilla-invitados.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
