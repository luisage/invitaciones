import { NextResponse, type NextRequest } from "next/server";
import {
  DURACION_SESION_MS,
  NOMBRE_COOKIE_SESION,
  opcionesCookieSesion,
} from "@/lib/auth/cookie-sesion";

// Verificación OPTIMISTA (research R1): solo revisa que exista la cookie de sesión. La
// autorización real (sesión válida, rol, pertenencia) la hace la DAL en cada página y acción.

export function proxy(request: NextRequest) {
  const token = request.cookies.get(NOMBRE_COOKIE_SESION)?.value;

  if (!token) {
    const login = new URL("/login", request.url);
    login.searchParams.set("siguiente", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  // Expiración deslizante de la cookie (la de la BD la renueva la DAL al validar).
  const respuesta = NextResponse.next();
  respuesta.cookies.set(
    NOMBRE_COOKIE_SESION,
    token,
    opcionesCookieSesion(
      new Date(Date.now() + DURACION_SESION_MS),
      request.nextUrl.protocol === "https:",
    ),
  );
  return respuesta;
}

export const config = {
  matcher: ["/admin/:path*", "/panel/:path*"],
};
