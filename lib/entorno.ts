import "server-only";
import { z } from "zod";

// Único módulo que lee process.env (research R18). Valida al importarse, así la app falla al
// arrancar con un mensaje que nombra la variable faltante en lugar de fallar a media petición.

const esquemaEntorno = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z
    .string()
    .min(1)
    .refine((valor) => /^postgres(ql)?:\/\//.test(valor), {
      message:
        "debe ser una cadena directa postgres:// o postgresql:// (no la de Accelerate prisma+postgres://)",
    }),
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  SESSION_SECRET: z.string().min(32, { message: "debe tener al menos 32 caracteres" }),
  NEXT_PUBLIC_WHATSAPP_NEGOCIO: z
    .string()
    .regex(/^\d{10}$/, { message: "debe tener 10 dígitos" }),
});

export type Entorno = z.infer<typeof esquemaEntorno>;

function cargarEntorno(): Entorno {
  const resultado = esquemaEntorno.safeParse(process.env);
  if (!resultado.success) {
    const detalle = resultado.error.issues
      .map((problema) => {
        const nombre = problema.path.join(".");
        const falta = process.env[nombre] === undefined || process.env[nombre] === "";
        return `  - ${nombre}: ${falta ? "falta" : problema.message}`;
      })
      .join("\n");
    throw new Error(`Variables de entorno inválidas (revisa .env o Vercel):\n${detalle}`);
  }
  return resultado.data;
}

export const entorno = cargarEntorno();

export const esProduccion = entorno.NODE_ENV === "production";
