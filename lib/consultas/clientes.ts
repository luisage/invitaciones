import "server-only";
import { db } from "@/lib/db";
import { requireAdmin, requireCliente } from "@/lib/auth/dal";
import { estaActiva } from "@/lib/reglas/activacion";
import type { Prisma } from "@/lib/generated/prisma/client";

// Consultas de clientes (HU-10) y de las invitaciones de un cliente (selector del panel).
// Cada consulta verifica permisos en la DAL antes de leer (principio V).

const seleccionInvitacion = {
  id: true,
  tipoEvento: true,
  festejados: true,
  fechaEvento: true,
  slug: true,
  modoActivacion: true,
  desactivacionAutomaticaEn: true,
} satisfies Prisma.InvitacionSelect;

type InvitacionFila = Prisma.InvitacionGetPayload<{ select: typeof seleccionInvitacion }>;

function conEstado(invitacion: InvitacionFila, ahora: Date) {
  return {
    id: invitacion.id,
    tipoEvento: invitacion.tipoEvento,
    festejados: invitacion.festejados,
    fechaEvento: invitacion.fechaEvento,
    slug: invitacion.slug,
    activa: estaActiva(invitacion, ahora),
  };
}

export type InvitacionResumida = ReturnType<typeof conEstado>;

/** Lista de clientes con buscador por nombre, teléfono, correo y usuario (HU-10). */
export async function listarClientes(busqueda: string) {
  await requireAdmin();
  const termino = busqueda.trim();
  const contiene = { contains: termino, mode: "insensitive" as const };
  const clientes = await db.cliente.findMany({
    where: termino
      ? {
          OR: [
            { nombreCompleto: contiene },
            { telefono: { contains: termino.replace(/[\s-]/g, "") } },
            { correo: contiene },
            { usuario: { usuario: contiene } },
          ],
        }
      : undefined,
    orderBy: { nombreCompleto: "asc" },
    select: {
      id: true,
      nombreCompleto: true,
      telefono: true,
      correo: true,
      usuario: { select: { usuario: true, activo: true } },
      invitaciones: { select: seleccionInvitacion, orderBy: { fechaEvento: "desc" } },
    },
  });
  const ahora = new Date();
  return clientes.map((cliente) => ({
    id: cliente.id,
    nombreCompleto: cliente.nombreCompleto,
    telefono: cliente.telefono,
    correo: cliente.correo,
    usuario: cliente.usuario.usuario,
    activo: cliente.usuario.activo,
    invitaciones: cliente.invitaciones.map((invitacion) => conEstado(invitacion, ahora)),
  }));
}

export type ClienteListado = Awaited<ReturnType<typeof listarClientes>>[number];

/** Detalle de un cliente para editarlo; null si no existe. */
export async function obtenerCliente(clienteId: string) {
  await requireAdmin();
  const cliente = await db.cliente.findUnique({
    where: { id: clienteId },
    select: {
      id: true,
      nombreCompleto: true,
      telefono: true,
      correo: true,
      notas: true,
      usuario: { select: { usuario: true, activo: true } },
      invitaciones: { select: seleccionInvitacion, orderBy: { fechaEvento: "desc" } },
    },
  });
  if (!cliente) return null;
  const ahora = new Date();
  return {
    ...cliente,
    usuario: cliente.usuario.usuario,
    activo: cliente.usuario.activo,
    invitaciones: cliente.invitaciones.map((invitacion) => conEstado(invitacion, ahora)),
  };
}

/** Invitaciones del cliente con sesión (selector de /panel). */
export async function invitacionesDelClienteActual(): Promise<InvitacionResumida[]> {
  const sesion = await requireCliente();
  const invitaciones = await db.invitacion.findMany({
    where: { clienteId: sesion.clienteId ?? "" },
    select: seleccionInvitacion,
    orderBy: { fechaEvento: "desc" },
  });
  const ahora = new Date();
  return invitaciones.map((invitacion) => conEstado(invitacion, ahora));
}
