// Constantes de la cookie de sesión, compartidas por lib/auth/sesion.ts y proxy.ts.
// Sin dependencias de servidor: proxy.ts no puede importar módulos "server-only".

export const NOMBRE_COOKIE_SESION = "sesion";
export const DURACION_SESION_MS = 30 * 24 * 60 * 60 * 1000;

export function opcionesCookieSesion(expira: Date, secure: boolean) {
  return { httpOnly: true, secure, sameSite: "lax" as const, path: "/", expires: expira };
}
