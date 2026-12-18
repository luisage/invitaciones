import { z } from "zod";
import { TipoEvento } from "@/lib/generated/prisma/enums";
import { casilla, id, texto } from "@/lib/validacion/comunes";

// Administración de la página pública (HU-15). data-model.md → Resena.estado,
// TrabajoRealizado.imagenId, TrabajoRealizado.titulo (1–80), TrabajoRealizado.tipoEvento,
// TrabajoRealizado.url (opcional), TrabajoRealizado.orden, MensajeContacto.atendido.

export const esquemaModerarResena = z.object({
  resenaId: id,
  estado: z.enum(["PUBLICADA", "OCULTA"]),
});

const urlOpcional = z
  .string()
  .trim()
  .max(2000, { error: "Máximo 2000 caracteres." })
  .nullish()
  .transform((valor) => valor || null)
  .pipe(z.url({ protocol: /^https?$/, error: "Escribe un link completo (https://…)." }).nullable());

export const esquemaTrabajo = z.object({
  /** Vacío al crear. */
  trabajoId: z
    .string()
    .max(40)
    .nullish()
    .transform((valor) => valor || null),
  imagenId: z.string({ error: "Sube la imagen del trabajo." }).min(1, { error: "Sube la imagen del trabajo." }).max(40),
  titulo: texto(1, 80),
  tipoEvento: z.enum(Object.values(TipoEvento) as [TipoEvento, ...TipoEvento[]], { error: "Elige el tipo de evento." }),
  url: urlOpcional,
});

export const esquemaEliminarTrabajo = z.object({ trabajoId: id });

export const esquemaOrdenarTrabajos = z.object({ ids: z.array(id).min(1).max(500) });

export const esquemaMensajeAtendido = z.object({ mensajeId: id, atendido: casilla });
