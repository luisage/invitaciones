"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashearContrasena, verificarContrasena } from "@/lib/auth/contrasenas";
import { requireCliente, resultadoDeErrorAcceso } from "@/lib/auth/dal";
import { cerrarSesionConCookie, iniciarSesionConCookie, invalidarSesionesDeUsuario } from "@/lib/auth/sesion";
import { exito, fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { esquemaCambiarContrasena, esquemaLogin } from "@/lib/validacion/clientes";
import type { Rol } from "@/lib/generated/prisma/enums";

// Inicio y cierre de sesión (HU-02) y cambio de contraseña del cliente (HU-28),
// contracts/acciones.md.

const CREDENCIALES_INCORRECTAS = "Usuario o contraseña incorrectos";
const CUENTA_DESACTIVADA = "Tu cuenta está desactivada. Contacta al negocio.";

// Hash argon2id de una contraseña que nadie usa: si el usuario no existe se verifica contra él,
// para que la respuesta tarde lo mismo y no revele qué usuarios existen.
const HASH_FICTICIO =
  "$argon2id$v=19$m=19456,t=2,p=1$AxoB5srRQa86adtIfL415g$CYzl3th5HiiFx1wduszr+936v9chEPE1luqU0pSfOgs";

/** Destino tras iniciar sesión: la ruta pedida si corresponde al rol, si no el inicio del rol. */
function destinoPorRol(rol: Rol, siguiente: string | undefined): string {
  const inicio = rol === "ADMIN" ? "/admin" : "/panel";
  const permitido = rol === "ADMIN" ? /^\/(admin|panel)(\/|$)/ : /^\/panel(\/|$)/;
  if (siguiente && siguiente.startsWith("/") && !siguiente.startsWith("//") && permitido.test(siguiente)) {
    return siguiente;
  }
  return inicio;
}

export async function iniciarSesion(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaLogin.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  const encontrado = await db.usuario.findUnique({ where: { usuario: datos.data.usuario } });
  const correcta = await verificarContrasena(encontrado?.hashContrasena ?? HASH_FICTICIO, datos.data.contrasena);
  if (!encontrado || !correcta) return fallo(CREDENCIALES_INCORRECTAS);
  if (!encontrado.activo) return fallo(CUENTA_DESACTIVADA);

  await iniciarSesionConCookie(encontrado.id);
  redirect(destinoPorRol(encontrado.rol, datos.data.siguiente));
}

export async function cerrarSesion(): Promise<void> {
  await cerrarSesionConCookie();
  redirect("/login");
}

/**
 * El cliente cambia su contraseña (HU-28). La actual debe ser correcta; la nueva cumple RN-16.
 * Cierra las demás sesiones del cliente (otros dispositivos) y mantiene la actual.
 */
export async function cambiarContrasena(_anterior: Resultado | null, formulario: FormData): Promise<Resultado> {
  const datos = esquemaCambiarContrasena.safeParse(Object.fromEntries(formulario));
  if (!datos.success) return fallo(MENSAJE_REVISA_CAMPOS, z.flattenError(datos.error).fieldErrors);

  try {
    const sesion = await requireCliente();
    const usuario = await db.usuario.findUniqueOrThrow({ where: { id: sesion.usuarioId }, select: { hashContrasena: true } });
    if (!(await verificarContrasena(usuario.hashContrasena, datos.data.actual))) {
      const mensaje = "La contraseña actual no es correcta.";
      return fallo(mensaje, { actual: [mensaje] });
    }
    await db.usuario.update({
      where: { id: sesion.usuarioId },
      data: { hashContrasena: await hashearContrasena(datos.data.nueva) },
    });
    await invalidarSesionesDeUsuario(sesion.usuarioId, { sesionId: sesion.sesionId });
    return exito();
  } catch (error) {
    return resultadoDeErrorAcceso(error);
  }
}
