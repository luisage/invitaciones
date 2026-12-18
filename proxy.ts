import { NextResponse, type NextRequest } from "next/server";
import {
  DURACION_SESION_MS,
  NOMBRE_COOKIE_SESION,
  opcionesCookieSesion,
} from "@/lib/auth/cookie-sesion";
import { existeLinkPersonalizado } from "@/lib/link-personalizado";

// Verificación OPTIMISTA (research R1): solo revisa que exista la cookie de sesión. La
// autorización real (sesión válida, rol, pertenencia) la hace la DAL en cada página y acción.

/** Vista previa `/i/{slug}` (un solo segmento; no el link personalizado ni el .ics). */
const VISTA_PREVIA = /^\/i\/[^/]+\/?$/;

/** Link personalizado `/i/{slug}/{token}`; los otros recursos de la invitación no son tokens. */
const LINK_PERSONALIZADO = /^\/i\/([^/]+)\/([^/]+)\/?$/;
const RECURSOS_INVITACION = new Set(["evento.ics", "acceso"]);

const PAGINA_NO_EXISTE = `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Invitación no encontrada</title>
<style>
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; background: #fafafa;
    color: #171717; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: .5rem; padding: 4rem 1.5rem; text-align: center; }
  h1 { margin: 0; font-size: 1.5rem; }
  p { margin: 0; color: #525252; }
  footer { border-top: 1px solid rgba(0,0,0,.1); padding: 1.5rem; text-align: center; font-size: .875rem; color: #525252; }
  a { color: inherit; }
</style>
</head>
<body>
<main><h1>Esta invitación no existe o fue retirada</h1><p>Revisa que el link esté completo.</p></main>
<footer><a href="/aviso-de-privacidad">Aviso de privacidad</a></footer>
</body>
</html>`;

function noExiste() {
  return new NextResponse(PAGINA_NO_EXISTE, {
    status: 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function proxy(request: NextRequest) {
  // Link del invitado: público (sin sesión). Si no existe, 404 real con el mismo mensaje
  // (contracts/rutas.md); la página vuelve a verificarlo por su cuenta.
  const link = LINK_PERSONALIZADO.exec(request.nextUrl.pathname);
  if (link) {
    const [, slug, segmento] = link;
    if (RECURSOS_INVITACION.has(segmento)) return NextResponse.next();
    return (await existeLinkPersonalizado(slug, segmento)) ? NextResponse.next() : noExiste();
  }

  const token = request.cookies.get(NOMBRE_COOKIE_SESION)?.value;

  if (!token) {
    // HU-35: sin sesión, la vista previa responde 404 con código HTTP real (la página, al
    // transmitirse por partes, ya no puede cambiar su código). Mismo mensaje que cualquier otro
    // caso "no existe", con el enlace al aviso de privacidad (FR-049).
    if (VISTA_PREVIA.test(request.nextUrl.pathname)) return noExiste();
    const login = new URL("/login", request.url);
    login.searchParams.set("siguiente", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  // Con sesión: la vista previa solo es para el cliente dueño o el admin (HU-35). La regla la
  // aplica la DAL en /i/{slug}/acceso; aquí solo se convierte su respuesta en un 404 real.
  if (VISTA_PREVIA.test(request.nextUrl.pathname)) {
    const ruta = request.nextUrl.pathname.replace(/\/$/, "");
    const acceso = await fetch(new URL(`${ruta}/acceso`, request.url), {
      headers: { cookie: request.headers.get("cookie") ?? "" },
      cache: "no-store",
    });
    if (acceso.status !== 204) return noExiste();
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
  matcher: ["/admin/:path*", "/panel/:path*", "/i/:slug", "/i/:slug/:segmento"],
};
