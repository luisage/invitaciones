import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { entorno } from "@/lib/entorno";

// Límite de envíos de ventana fija en Postgres (research R9, principio V). Sin Redis/KV.
// La IP nunca se guarda en claro: solo su HMAC con SESSION_SECRET.

export const LIMITES = {
  /** Formulario de contacto de la página pública: 5 por hora por IP. */
  contacto: { maximo: 5, ventanaMs: 60 * 60 * 1000 },
  /** Confirmación de asistencia (incluye el comentario): 20 por hora por token. */
  confirmacion: { maximo: 20, ventanaMs: 60 * 60 * 1000 },
} as const;

export type Formulario = keyof typeof LIMITES;

export type ResultadoLimite = { permitido: true } | { permitido: false; reintentarEn: Date };

export function hashearIp(ip: string): string {
  return createHmac("sha256", entorno.SESSION_SECRET).update(`ip:${ip}`).digest("hex").slice(0, 32);
}

/** IP del visitante según los encabezados del proxy de Vercel. */
export async function ipDePeticion(): Promise<string> {
  const encabezados = await headers();
  const reenviada = encabezados.get("x-forwarded-for")?.split(",")[0]?.trim();
  return reenviada || encabezados.get("x-real-ip") || "desconocida";
}

export function claveLimite(formulario: Formulario, ip: string, token?: string): string {
  return [formulario, hashearIp(ip), token].filter(Boolean).join(":");
}

/**
 * Registra un envío y dice si está permitido. Atómico (un solo INSERT … ON CONFLICT), así dos
 * envíos simultáneos no se saltan el límite. Al vencer la ventana, el conteo reinicia.
 */
export async function consumirEnvio(
  formulario: Formulario,
  { ip, token }: { ip: string; token?: string },
  ahora: Date = new Date(),
): Promise<ResultadoLimite> {
  const { maximo, ventanaMs } = LIMITES[formulario];
  const clave = claveLimite(formulario, ip, token);
  const inicioVentanaVigente = new Date(ahora.getTime() - ventanaMs);

  const [fila] = await db.$queryRaw<{ conteo: number; ventanaInicio: Date }[]>`
    INSERT INTO "LimiteEnvio" ("id", "clave", "ventanaInicio", "conteo", "creadoEn", "actualizadoEn")
    VALUES (${randomUUID()}, ${clave}, ${ahora}, 1, ${ahora}, ${ahora})
    ON CONFLICT ("clave") DO UPDATE SET
      "conteo" = CASE WHEN "LimiteEnvio"."ventanaInicio" <= ${inicioVentanaVigente}
                      THEN 1 ELSE "LimiteEnvio"."conteo" + 1 END,
      "ventanaInicio" = CASE WHEN "LimiteEnvio"."ventanaInicio" <= ${inicioVentanaVigente}
                             THEN ${ahora} ELSE "LimiteEnvio"."ventanaInicio" END,
      "actualizadoEn" = ${ahora}
    RETURNING "conteo", "ventanaInicio"`;

  if (fila.conteo <= maximo) return { permitido: true };
  return { permitido: false, reintentarEn: new Date(fila.ventanaInicio.getTime() + ventanaMs) };
}
