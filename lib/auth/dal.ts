import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { fallo, type Resultado } from "@/lib/resultado";
import { estaActiva } from "@/lib/reglas/activacion";
import { leerSesionDeCookie, type SesionUsuario } from "@/lib/auth/sesion";
import type { Rol } from "@/lib/generated/prisma/enums";

// Capa de acceso a datos (DAL): la autorización real (principio V, research R1). El proxy solo
// redirige de forma optimista; toda página, consulta y Server Action pasa por aquí.

export type CodigoAcceso = "NO_AUTENTICADO" | "PROHIBIDO" | "NO_ENCONTRADO" | "SOLO_LECTURA";

const MENSAJES: Record<CodigoAcceso, string> = {
  NO_AUTENTICADO: "Tu sesión terminó. Vuelve a iniciar sesión.",
  PROHIBIDO: "No tienes permiso para hacer esto.",
  NO_ENCONTRADO: "No encontramos lo que buscas.",
  SOLO_LECTURA: "La invitación está inactiva; solo puedes consultarla.",
};

export class ErrorAcceso extends Error {
  constructor(readonly codigo: CodigoAcceso) {
    super(MENSAJES[codigo]);
    this.name = "ErrorAcceso";
  }
}

export type AccesoInvitacion = {
  sesion: SesionUsuario;
  invitacion: { id: string; clienteId: string; activa: boolean };
};

// ─── Reglas puras sobre una sesión ya leída (probadas en tests/integracion/permisos) ─────────

export function verificarSesion(sesion: SesionUsuario | null): SesionUsuario {
  if (!sesion) throw new ErrorAcceso("NO_AUTENTICADO");
  return sesion;
}

export function verificarRol(sesion: SesionUsuario | null, roles: readonly Rol[]): SesionUsuario {
  const valida = verificarSesion(sesion);
  if (!roles.includes(valida.rol)) throw new ErrorAcceso("PROHIBIDO");
  return valida;
}

/**
 * ADMIN accede a cualquier invitación (HU-16). CLIENTE solo a las suyas (RN-08); una invitación
 * ajena responde igual que una inexistente. Con `escritura`, un CLIENTE en una invitación
 * inactiva queda en solo lectura (HU-12); el ADMIN siempre puede escribir.
 */
export async function verificarAccesoInvitacion(
  sesion: SesionUsuario | null,
  invitacionId: string,
  { escritura = false }: { escritura?: boolean } = {},
  ahora: Date = new Date(),
): Promise<AccesoInvitacion> {
  const valida = verificarRol(sesion, ["ADMIN", "CLIENTE"]);
  const invitacion = await db.invitacion.findUnique({
    where: { id: invitacionId },
    select: { id: true, clienteId: true, modoActivacion: true, desactivacionAutomaticaEn: true },
  });
  if (!invitacion) throw new ErrorAcceso("NO_ENCONTRADO");
  if (valida.rol === "CLIENTE" && invitacion.clienteId !== valida.clienteId) {
    throw new ErrorAcceso("NO_ENCONTRADO");
  }

  const activa = estaActiva(invitacion, ahora);
  if (escritura && valida.rol === "CLIENTE" && !activa) {
    throw new ErrorAcceso("SOLO_LECTURA");
  }

  return {
    sesion: valida,
    invitacion: { id: invitacion.id, clienteId: invitacion.clienteId, activa },
  };
}

// ─── Funciones para páginas, consultas y acciones (leen la cookie de la petición) ───────────

/** Sesión de la petición actual (una sola lectura por petición). Null si no hay sesión válida. */
export const getSesion = cache(leerSesionDeCookie);

/** CLIENTE o ADMIN. */
export async function requireSesion(): Promise<SesionUsuario> {
  return verificarRol(await getSesion(), ["ADMIN", "CLIENTE"]);
}

export async function requireAdmin(): Promise<SesionUsuario> {
  return verificarRol(await getSesion(), ["ADMIN"]);
}

export async function requireCliente(): Promise<SesionUsuario> {
  return verificarRol(await getSesion(), ["CLIENTE"]);
}

export async function requireAccesoInvitacion(
  invitacionId: string,
  opciones: { escritura?: boolean } = {},
): Promise<AccesoInvitacion> {
  return verificarAccesoInvitacion(await getSesion(), invitacionId, opciones);
}

// ─── Adaptadores ────────────────────────────────────────────────────────────

/** En una Server Action: convierte un ErrorAcceso en Resultado; cualquier otro error se relanza. */
export function resultadoDeErrorAcceso(error: unknown): Resultado<never> {
  if (error instanceof ErrorAcceso) return fallo(error.message, undefined, { codigo: error.codigo });
  throw error;
}

/**
 * En una página: sin sesión → /login; ajeno o inexistente → 404 (no se revela que existe).
 * Ejemplo: `const { invitacion } = await paraPagina(requireAccesoInvitacion(id));`
 */
export async function paraPagina<T>(promesa: Promise<T>): Promise<T> {
  try {
    return await promesa;
  } catch (error) {
    if (error instanceof ErrorAcceso) {
      if (error.codigo === "NO_AUTENTICADO") redirect("/login");
      notFound();
    }
    throw error;
  }
}
