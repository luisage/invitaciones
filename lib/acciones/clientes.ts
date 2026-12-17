"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { hashearContrasena } from "@/lib/auth/contrasenas";
import { invalidarSesionesDeUsuario } from "@/lib/auth/sesion";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import {
  esquemaCrearCliente,
  esquemaEditarCliente,
  esquemaEstadoCliente,
  esquemaResetearContrasena,
} from "@/lib/validacion/clientes";
import { Prisma } from "@/lib/generated/prisma/client";

// Gestión de clientes, solo administrador (HU-10, contracts/acciones.md).

const USUARIO_REPETIDO = "Ese usuario ya existe";
const CLIENTE_NO_EXISTE = "Ese cliente no existe.";

function erroresDe(error: z.ZodError) {
  return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(error).fieldErrors);
}

function esUsuarioRepetido(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function crearCliente(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaCrearCliente.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);

  let clienteId: string;
  try {
    await requireAdmin();
    const { usuario, contrasena, ...cliente } = datos.data;
    if (await db.usuario.findUnique({ where: { usuario }, select: { id: true } })) {
      return fallo(USUARIO_REPETIDO, { usuario: [USUARIO_REPETIDO] });
    }
    const creado = await db.usuario.create({
      data: {
        usuario,
        hashContrasena: await hashearContrasena(contrasena),
        rol: "CLIENTE",
        cliente: { create: cliente },
      },
      select: { cliente: { select: { id: true } } },
    });
    clienteId = creado.cliente!.id;
  } catch (error) {
    // Dos altas simultáneas con el mismo usuario: lo detecta el índice único.
    if (esUsuarioRepetido(error)) return fallo(USUARIO_REPETIDO, { usuario: [USUARIO_REPETIDO] });
    return resultadoDeErrorAcceso(error);
  }
  redirect(`/admin/clientes/${clienteId}?creado=1`);
}

export async function editarCliente(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaEditarCliente.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);

  try {
    await requireAdmin();
    const { clienteId, ...cliente } = datos.data;
    const { count } = await db.cliente.updateMany({ where: { id: clienteId }, data: cliente });
    if (count === 0) return fallo(CLIENTE_NO_EXISTE);
    refresh();
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

export async function resetearContrasena(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaResetearContrasena.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);

  try {
    await requireAdmin();
    const cliente = await db.cliente.findUnique({ where: { id: datos.data.clienteId }, select: { usuarioId: true } });
    if (!cliente) return fallo(CLIENTE_NO_EXISTE);
    await db.usuario.update({
      where: { id: cliente.usuarioId },
      data: { hashContrasena: await hashearContrasena(datos.data.nueva) },
    });
    // Con la contraseña nueva, toda sesión abierta del cliente se cierra (research R2).
    await invalidarSesionesDeUsuario(cliente.usuarioId);
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}

export async function cambiarEstadoCliente(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaEstadoCliente.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return erroresDe(datos.error);

  try {
    await requireAdmin();
    const cliente = await db.cliente.findUnique({ where: { id: datos.data.clienteId }, select: { usuarioId: true } });
    if (!cliente) return fallo(CLIENTE_NO_EXISTE);
    await db.usuario.update({ where: { id: cliente.usuarioId }, data: { activo: datos.data.activo } });
    // Desactivado → no puede seguir usando una sesión abierta (HU-02).
    if (!datos.data.activo) await invalidarSesionesDeUsuario(cliente.usuarioId);
    refresh();
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
