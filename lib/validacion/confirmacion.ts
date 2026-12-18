import { z } from "zod";
import { PATRON_TOKEN } from "@/lib/tokens";
import { textoOpcional } from "@/lib/validacion/comunes";

// Confirmación de asistencia con su comentario único (HU-32, RN-14). data-model.md →
// Confirmacion.comentario (1–300 o nulo; vacío = sin comentario / borrar). El tope de pases
// depende del invitado: en el navegador se pasa `asignados`; el servidor lo vuelve a comprobar
// contra la BD dentro de la transacción (RN-05).

export const LONGITUD_MAXIMA_COMENTARIO = 300;

export function esquemaConfirmacion(asignados?: number) {
  return z
    .object({
      token: z.string().regex(PATRON_TOKEN, { error: "El link no es válido." }),
      asiste: z.enum(["si", "no"], { error: "Elige si asistirán." }).transform((valor) => valor === "si"),
      pases: z.preprocess(
        (valor) => (valor === "" || valor === null ? undefined : valor),
        z.coerce.number({ error: "Elige cuántos pases usarán." }).int().optional(),
      ),
      comentario: textoOpcional(LONGITUD_MAXIMA_COMENTARIO),
    })
    .superRefine((datos, contexto) => {
      if (!datos.asiste) return;
      const tope = asignados ?? Number.POSITIVE_INFINITY;
      if (datos.pases === undefined || datos.pases < 1 || datos.pases > tope) {
        contexto.addIssue({
          code: "custom",
          path: ["pases"],
          message: asignados ? `Elige de 1 a ${asignados} pases.` : "Elige cuántos pases usarán.",
        });
      }
    });
}

export type DatosConfirmacion = z.infer<ReturnType<typeof esquemaConfirmacion>>;
