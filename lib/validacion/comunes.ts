import { z } from "zod";
import { cdmxLocalAUtc, diaCdmxAUtc } from "@/lib/fechas";
import { pesosACentavos } from "@/lib/dinero";

// Esquemas Zod comunes. Se ejecutan igual en el navegador (componente Formulario) y en el
// servidor (Server Actions) — principio V. Mensajes en español de México.

// Mensajes por defecto en español para los casos sin mensaje propio.
z.config(z.locales.es());

const MENSAJE_OBLIGATORIO = "Este campo es obligatorio.";

/** Texto obligatorio, sin espacios al inicio o al final. Vacío → "Este campo es obligatorio.". */
export function texto(min: number, max: number) {
  const base = z.string({ error: MENSAJE_OBLIGATORIO }).trim().min(1, { error: MENSAJE_OBLIGATORIO });
  return (min > 1 ? base.min(min, { error: `Escribe al menos ${min} caracteres.` }) : base).max(max, {
    error: `Máximo ${max} caracteres.`,
  });
}

/** Texto opcional: vacío o solo espacios se convierte en `null`. */
export function textoOpcional(max: number) {
  return z
    .string()
    .trim()
    .max(max, { error: `Máximo ${max} caracteres.` })
    .nullish()
    .transform((valor) => (valor ? valor : null));
}

/** Quita espacios y guiones: "773 133-9934" → "7731339934". */
function limpiarTelefono(valor: string): string {
  return valor.replace(/[\s-]/g, "");
}

const MENSAJE_TELEFONO = "El teléfono debe tener 10 dígitos.";

export const telefono = z
  .string({ error: MENSAJE_OBLIGATORIO })
  .transform(limpiarTelefono)
  .pipe(z.string().regex(/^\d{10}$/, { error: MENSAJE_TELEFONO }));

export const telefonoOpcional = z
  .string()
  .nullish()
  .transform((valor) => (valor ? limpiarTelefono(valor) : null))
  .pipe(z.string().regex(/^\d{10}$/, { error: MENSAJE_TELEFONO }).nullable());

export const correoOpcional = z
  .string()
  .trim()
  .nullish()
  .transform((valor) => (valor ? valor.toLowerCase() : null))
  .pipe(z.email({ error: "Escribe un correo válido." }).nullable());

function esValida(convertir: (valor: string) => Date) {
  return (valor: string) => {
    try {
      convertir(valor);
      return true;
    } catch {
      return false;
    }
  };
}

/** Día `YYYY-MM-DD` (input date), interpretado como día de CDMX. Se conserva como texto. */
export const dia = z
  .string({ error: MENSAJE_OBLIGATORIO })
  .min(1, { error: MENSAJE_OBLIGATORIO })
  .refine(esValida(diaCdmxAUtc), { error: "Escribe una fecha válida." });

/** Fecha y hora `YYYY-MM-DDTHH:mm` (input datetime-local), interpretada como hora de CDMX. */
export const fechaHora = z
  .string({ error: MENSAJE_OBLIGATORIO })
  .min(1, { error: MENSAJE_OBLIGATORIO })
  .refine(esValida(cdmxLocalAUtc), { error: "Escribe una fecha y hora válidas." });

/** Monto en pesos ("1,234.50") → centavos (Int ≥ 0). */
export const montoPesos = z
  .union([z.string(), z.number()], { error: MENSAJE_OBLIGATORIO })
  .refine((valor) => String(valor).trim() !== "", { error: MENSAJE_OBLIGATORIO })
  .refine(
    (valor) => {
      try {
        pesosACentavos(valor);
        return true;
      } catch {
        return false;
      }
    },
    { error: "Escribe un monto válido, con máximo 2 decimales." },
  )
  .transform((valor) => pesosACentavos(valor));

/** Monto en pesos estrictamente mayor que 0 → centavos. */
export const montoPesosPositivo = montoPesos.refine((centavos) => centavos > 0, {
  error: "El monto debe ser mayor a $0.00.",
});

/** Contraseña en texto plano (antes del hash): mínimo 8 caracteres en todos los casos (RN-16). */
export const contrasena = z
  .string({ error: MENSAJE_OBLIGATORIO })
  .min(8, { error: "La contraseña debe tener al menos 8 caracteres." })
  .max(128, { error: "Máximo 128 caracteres." });

/** Entero en un rango (acepta el texto que envía un formulario). */
export function entero(min: number, max: number, mensaje?: string) {
  return z.coerce
    .number({ error: MENSAJE_OBLIGATORIO })
    .int({ error: "Escribe un número entero." })
    .min(min, { error: mensaje ?? `Debe ser al menos ${min}.` })
    .max(max, { error: mensaje ?? `Debe ser como máximo ${max}.` });
}

/** Casilla de un formulario: "on"/"true" → true; ausente → false. */
export const casilla = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((valor) => valor === true || valor === "on" || valor === "true");

/** Id de registro (cuid). */
export const id = z.string().min(1, { error: "Falta el identificador." }).max(40);
