import "server-only";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { formatearDiaCortoYHora } from "@/lib/fechas";

// Administración de la página pública (HU-15) y del hero (HU-01). Solo administrador.

export async function listarResenasAdmin() {
  await requireAdmin();
  const resenas = await db.resena.findMany({
    orderBy: [{ estado: "asc" }, { creadoEn: "desc" }],
    select: {
      id: true,
      calificacion: true,
      texto: true,
      estado: true,
      creadoEn: true,
      invitacion: { select: { id: true, festejados: true, tipoEvento: true, cliente: { select: { nombreCompleto: true } } } },
    },
  });
  return resenas.map(({ creadoEn, ...resena }) => ({ ...resena, fecha: formatearDiaCortoYHora(creadoEn) }));
}

export type ResenaAdmin = Awaited<ReturnType<typeof listarResenasAdmin>>[number];

export async function listarTrabajosAdmin() {
  await requireAdmin();
  return db.trabajoRealizado.findMany({
    orderBy: [{ orden: "asc" }, { creadoEn: "asc" }],
    select: {
      id: true,
      titulo: true,
      tipoEvento: true,
      url: true,
      imagen: { select: { id: true, urlSegura: true } },
    },
  });
}

export type TrabajoAdmin = Awaited<ReturnType<typeof listarTrabajosAdmin>>[number];

export async function listarMensajes() {
  await requireAdmin();
  const mensajes = await db.mensajeContacto.findMany({
    orderBy: [{ atendido: "asc" }, { creadoEn: "desc" }],
    select: { id: true, nombre: true, telefono: true, correo: true, tipoEvento: true, mensaje: true, atendido: true, creadoEn: true },
  });
  return mensajes.map(({ creadoEn, ...mensaje }) => ({ ...mensaje, fecha: formatearDiaCortoYHora(creadoEn) }));
}

export type MensajeAdmin = Awaited<ReturnType<typeof listarMensajes>>[number];

export async function obtenerHero() {
  await requireAdmin();
  const ajustes = await db.ajustes.findUnique({
    where: { id: 1 },
    select: {
      heroImagen: { select: { id: true, urlSegura: true, formato: true } },
      heroVideo: { select: { id: true, urlSegura: true, formato: true } },
    },
  });
  return { imagen: ajustes?.heroImagen ?? null, video: ajustes?.heroVideo ?? null };
}
