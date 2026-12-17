"use client";

import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { Formulario } from "@/components/ui/Formulario";
import { iniciarSesion } from "@/lib/acciones/sesion";
import { esquemaLogin } from "@/lib/validacion/clientes";

export function FormularioLogin({ siguiente }: { siguiente?: string }) {
  return (
    <Formulario esquema={esquemaLogin} accion={iniciarSesion}>
      {siguiente && <input type="hidden" name="siguiente" value={siguiente} />}
      <Campo name="usuario" etiqueta="Usuario" autoComplete="username" autoCapitalize="none" spellCheck={false} />
      <Campo name="contrasena" etiqueta="Contraseña" type="password" autoComplete="current-password" />
      <Boton type="submit" anchoCompleto textoPendiente="Entrando…">
        Iniciar sesión
      </Boton>
    </Formulario>
  );
}
