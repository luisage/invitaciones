import { z } from "zod";
import { id, texto } from "@/lib/validacion/comunes";

// Reseña del servicio (HU-27). data-model.md → Resena.invitacionId (una por invitación),
// Resena.calificacion (1–5), Resena.texto (1–1000), Resena.estado (nace PENDIENTE).

export const esquemaResena = z.object({
  invitacionId: id,
  calificacion: z.preprocess(
    (valor) => (valor === "" || valor === null ? undefined : valor),
    z.coerce
      .number({ error: "Elige de 1 a 5 estrellas." })
      .int({ error: "Elige de 1 a 5 estrellas." })
      .min(1, { error: "Elige de 1 a 5 estrellas." })
      .max(5, { error: "Elige de 1 a 5 estrellas." }),
  ),
  texto: texto(1, 1000),
});
