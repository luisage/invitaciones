import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { entorno, esProduccion } from "@/lib/entorno";
import type { Rol } from "@/lib/generated/prisma/enums";
import {
  DURACION_SESION_MS,
  NOMBRE_COOKIE_SESION,
  opcionesCookieSesion,
} from "@/lib/auth/cookie-sesion";

// Sesiones en BD (research R2): cookie httpOnly con un token opaco aleatorio; en BD solo se guarda
// su hash (HMAC-SHA-256 con SESSION_SECRET como pimienta). Expiración deslizante de 30 días.
// Guardarlas en BD permite cerrarlas todas al desactivar un cliente o resetear su contraseña.

// La expiración en BD se renueva como máximo una vez al día, para no escribir en cada petición.
const RENOVAR_SI_QUEDAN_MENOS_DE_MS = DURACION_SESION_MS - 24 * 60 * 60 * 1000;

export type SesionUsuario = {
  sesionId: string;
  usuarioId: string;
  usuario: string;
  rol: Rol;
  /** Solo para rol CLIENTE. */
  clienteId: string | null;
};

export function hashearToken(token: string): string {
  return createHmac("sha256", entorno.SESSION_SECRET).update(token).digest("hex");
}

/** Crea la sesión en BD y devuelve el token en claro (solo para la cookie). */
export async function crearSesion(
  usuarioId: string,
  ahora: Date = new Date(),
): Promise<{ token: string; expiraEn: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiraEn = new Date(ahora.getTime() + DURACION_SESION_MS);
  await db.sesion.create({ data: { usuarioId, hashToken: hashearToken(token), expiraEn } });
  return { token, expiraEn };
}

/**
 * Valida un token: existe, no ha expirado y el usuario está activo. Renueva la expiración
 * (deslizante). Devuelve null si no es válida; borra las sesiones expiradas o de usuarios
 * inactivos que encuentre.
 */
export async function validarTokenSesion(
  token: string,
  ahora: Date = new Date(),
): Promise<SesionUsuario | null> {
  const sesion = await db.sesion.findUnique({
    where: { hashToken: hashearToken(token) },
    include: { usuario: { include: { cliente: { select: { id: true } } } } },
  });
  if (!sesion) return null;

  if (sesion.expiraEn.getTime() <= ahora.getTime() || !sesion.usuario.activo) {
    await db.sesion.deleteMany({ where: { id: sesion.id } });
    return null;
  }

  if (sesion.expiraEn.getTime() - ahora.getTime() < RENOVAR_SI_QUEDAN_MENOS_DE_MS) {
    await db.sesion.update({
      where: { id: sesion.id },
      data: { expiraEn: new Date(ahora.getTime() + DURACION_SESION_MS) },
    });
  }

  return {
    sesionId: sesion.id,
    usuarioId: sesion.usuarioId,
    usuario: sesion.usuario.usuario,
    rol: sesion.usuario.rol,
    clienteId: sesion.usuario.cliente?.id ?? null,
  };
}

/** Cierra todas las sesiones de un usuario (desactivar, resetear o cambiar contraseña). */
export async function invalidarSesionesDeUsuario(
  usuarioId: string,
  excepto?: { sesionId: string },
): Promise<void> {
  await db.sesion.deleteMany({
    where: { usuarioId, ...(excepto ? { NOT: { id: excepto.sesionId } } : {}) },
  });
}

// ─── Cookie (solo en Server Actions / Route Handlers para escribir) ──────────

/** Lee y valida la cookie de la petición actual. */
export async function leerSesionDeCookie(): Promise<SesionUsuario | null> {
  const token = (await cookies()).get(NOMBRE_COOKIE_SESION)?.value;
  if (!token) return null;
  // La validación compara con la hora actual: con Cache Components hay que declararlo (io) para
  // que no se intente fijar en un prerender.
  await io();
  return validarTokenSesion(token);
}

/** Inicia sesión: crea la sesión y escribe la cookie. Solo en una Server Action. */
export async function iniciarSesionConCookie(usuarioId: string): Promise<void> {
  const { token, expiraEn } = await crearSesion(usuarioId);
  (await cookies()).set(NOMBRE_COOKIE_SESION, token, opcionesCookieSesion(expiraEn, esProduccion));
}

/** Cierra la sesión actual: la borra en BD y elimina la cookie. Solo en una Server Action. */
export async function cerrarSesionConCookie(): Promise<void> {
  const almacen = await cookies();
  const token = almacen.get(NOMBRE_COOKIE_SESION)?.value;
  if (token) {
    await db.sesion.deleteMany({ where: { hashToken: hashearToken(token) } });
  }
  almacen.delete(NOMBRE_COOKIE_SESION);
}
