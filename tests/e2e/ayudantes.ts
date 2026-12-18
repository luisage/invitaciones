import { execFileSync } from "node:child_process";
import { expect, type Page, type TestInfo } from "@playwright/test";
import { Pool } from "pg";
import { claveDiaCdmx, sumarDias } from "@/lib/fechas";
import { generarToken } from "@/lib/tokens";
import { normalizarNombre } from "@/lib/validacion/invitados";

// Ayudantes de las pruebas E2E, siempre contra la BASE DE PRUEBAS (DATABASE_URL_TEST):
//   - `consulta`: lecturas y cambios simples con SQL (pg);
//   - `datos`: lo que necesita Prisma y las fixtures compartidas (tests/e2e/datos.ts con tsx);
//   - pasos comunes: iniciar sesión, contextos de otra persona y revisión de desbordes.

process.loadEnvFile(".env");
const url = process.env.DATABASE_URL_TEST;
if (!url) throw new Error("Falta DATABASE_URL_TEST en .env.");

const pool = new Pool({ connectionString: url, max: 4 });

export async function consulta<T = Record<string, unknown>>(sql: string, parametros: unknown[] = []): Promise<T[]> {
  return (await pool.query(sql, parametros)).rows as T[];
}

/** Ejecuta una acción de tests/e2e/datos.ts y devuelve su resultado. */
export function datos<T>(accion: string, ...argumentos: string[]): T {
  const salida = execFileSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "tests/e2e/datos.ts", accion, ...argumentos], {
    encoding: "utf8",
  });
  return JSON.parse(salida) as T;
}

export const ADMIN = { usuario: "admin.e2e", contrasena: "clave-admin-e2e" };
export const CONTRASENA_CLIENTE = "clave-cliente-e2e";

/** Sufijo único por prueba y proyecto (los tres anchos corren en paralelo sobre la misma base). */
export function sufijo(info: TestInfo): string {
  return `${info.project.name.slice(0, 3)}${generarToken(5).toLowerCase()}`;
}

/** Día de CDMX a `n` días de hoy ("YYYY-MM-DD"). */
export function dia(n: number): string {
  return sumarDias(claveDiaCdmx(new Date()), n);
}

export function crearClienteConAcceso(usuario: string, nombre = `Cliente ${usuario}`, activo = true) {
  return datos<{ usuarioId: string; clienteId: string }>("cliente", usuario, CONTRASENA_CLIENTE, nombre, String(activo));
}

/** Invitación activa (Boda de "Ana & Luis", evento en 30 días, límite en 20) con su venta. */
export function crearInvitacionActiva(clienteId: string, slug: string) {
  return datos<{ id: string; slug: string }>("invitacion", clienteId, slug, `${dia(30)}T13:00`, dia(20));
}

export async function crearInvitado(
  invitacionId: string,
  nombre: string,
  pases: number,
  extra: { telefono?: string; notas?: string } = {},
): Promise<{ id: string; token: string }> {
  const token = generarToken();
  const [fila] = await consulta<{ id: string }>(
    `insert into "Invitado" (id,"invitacionId",nombre,"nombreNormalizado",pases,token,telefono,notas,"actualizadoEn")
     values (gen_random_uuid()::text,$1,$2,$3,$4,$5,$6,$7,now()) returning id`,
    [invitacionId, nombre, normalizarNombre(nombre), pases, token, extra.telefono ?? null, extra.notas ?? null],
  );
  return { id: fila.id, token };
}

/** Inicia sesión y deja una sola copia de la página en el DOM (Next conserva las visitadas ocultas). */
export async function iniciarSesion(page: Page, usuario: string, contrasena: string) {
  await page.goto("/login");
  await page.getByLabel("Usuario").fill(usuario);
  await page.getByLabel("Contraseña").fill(contrasena);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
  await page.goto(page.url());
}

/** Principio IV: ninguna pantalla con desborde horizontal. */
export async function esperarSinDesborde(page: Page) {
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(desborde, `desborde horizontal en ${page.url()}`).toBeLessThanOrEqual(0);
}

/** Opciones para abrir otro contexto (otra persona) con el mismo ancho, idioma y servidor. */
export function opcionesContexto(info: TestInfo, extra: Record<string, unknown> = {}) {
  const uso = info.project.use;
  return {
    baseURL: uso.baseURL,
    viewport: uso.viewport,
    isMobile: uso.isMobile,
    hasTouch: uso.hasTouch,
    locale: uso.locale,
    timezoneId: uso.timezoneId,
    ...extra,
  };
}
