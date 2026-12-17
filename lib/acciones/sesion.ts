"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { verificarContrasena } from "@/lib/auth/contrasenas";
import { cerrarSesionConCookie, iniciarSesionConCookie } from "@/lib/auth/sesion";
import { fallo, MENSAJE_REVISA_CAMPOS, type Resultado } from "@/lib/resultado";
import { esquemaLogin } from "@/lib/validacion/clientes";
import type { Rol } from "@/lib/generated/prisma/enums";

// Inicio y cierre de sesión (HU-02, contracts/acciones.md).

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
