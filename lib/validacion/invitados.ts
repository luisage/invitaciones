import { z } from "zod";
import { MAX_PASES_INVITACION } from "@/lib/reglas/pases";
import { id, telefonoOpcional, texto, textoOpcional } from "@/lib/validacion/comunes";

// Invitado (HU-21). data-model.md → Invitado.nombre (1–120), Invitado.nombreNormalizado,
// Invitado.pases (≥ 1; Σ ≤ 300 se valida en el servidor), Invitado.telefono (10 dígitos, opcional),
// Invitado.notas (≤ 500, opcional; nunca se envía a la invitación pública).

/**
 * Nombre para detectar duplicados (HU-22): minúsculas, sin acentos ni espacios extra.
 * "  Familia  PÉREZ " → "familia perez".
 */
export function normalizarNombre(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export const camposInvitado = {
  nombre: texto(1, 120),
  pases: z.preprocess(
    (valor) => (typeof valor === "string" && valor.trim() === "" ? undefined : valor),
    z.coerce
      .number({ error: "Escribe el número de pases." })
      .int({ error: "Escribe un número entero." })
      .min(1, { error: "Asigna al menos 1 pase." })
      .max(MAX_PASES_INVITACION, { error: `Máximo ${MAX_PASES_INVITACION} pases por invitación.` }),
  ),
  telefono: telefonoOpcional,
  notas: textoOpcional(500),
};

export const esquemaInvitado = z.object({
  invitacionId: id,
  /** Vacío al crear. */
  invitadoId: z
    .string()
    .max(40)
    .nullish()
    .transform((valor) => valor || null),
  ...camposInvitado,
});

export type DatosInvitado = z.infer<typeof esquemaInvitado>;

export const esquemaEliminarInvitado = z.object({ invitadoId: id });

export const esquemaMarcarEnviado = z.object({
  invitadoId: id,
  medio: z.enum(["WHATSAPP", "COPIAR"]),
});
