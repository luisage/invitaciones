import { z } from "zod";
import { TipoEvento } from "@/lib/generated/prisma/enums";
import { correoOpcional, telefono, texto } from "@/lib/validacion/comunes";

// Formulario de contacto de la página pública (HU-01). data-model.md → MensajeContacto.nombre
// (2–120), MensajeContacto.telefono (10 dígitos), MensajeContacto.correo (opcional, válido),
// MensajeContacto.tipoEvento (obligatorio), MensajeContacto.mensaje (1–1000).
// `sitio` es un campo trampa (honeypot) oculto: una persona lo deja vacío; un bot suele llenarlo.

export const esquemaContacto = z.object({
  nombre: texto(2, 120),
  telefono,
  correo: correoOpcional,
  tipoEvento: z.enum(Object.values(TipoEvento) as [TipoEvento, ...TipoEvento[]], { error: "Elige el tipo de evento." }),
  mensaje: texto(1, 1000),
  sitio: z.string().max(200).optional(),
});

export type DatosContacto = z.infer<typeof esquemaContacto>;
