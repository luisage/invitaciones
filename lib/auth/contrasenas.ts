import { hash, verify } from "@node-rs/argon2";

// Hash de contraseñas con argon2id (research R2). Este módulo no importa "server-only" porque
// también lo usa la semilla (prisma/seed.ts), que corre fuera de Next.js; aun así nunca debe
// importarse desde un componente cliente (es un módulo nativo de Node).

// Parámetros mínimos recomendados por OWASP para argon2id (19 MiB, 2 iteraciones, 1 hilo).
// El algoritmo por defecto de @node-rs/argon2 es argon2id.
const OPCIONES = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const;

export async function hashearContrasena(contrasena: string): Promise<string> {
  return hash(contrasena, OPCIONES);
}

/** Devuelve false (nunca lanza) si el hash está mal formado. */
export async function verificarContrasena(hashGuardado: string, contrasena: string): Promise<boolean> {
  try {
    return await verify(hashGuardado, contrasena);
  } catch {
    return false;
  }
}
