"use client";

import { useState } from "react";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { Formulario } from "@/components/ui/Formulario";
import { cambiarContrasena } from "@/lib/acciones/sesion";
import { esquemaCambiarContrasena } from "@/lib/validacion/clientes";

// Cambio de contraseña del cliente (HU-28). Valida en el navegador y en el servidor con el
// mismo esquema (principio V). Al terminar se limpian los campos.

export function FormularioCambiarContrasena() {
  const [clave, setClave] = useState(0);
  const [listo, setListo] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      {listo && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-green-800">
          Contraseña actualizada. Cerramos tu sesión en los demás dispositivos.
        </p>
      )}
      <Formulario
        key={clave}
        esquema={esquemaCambiarContrasena}
        accion={cambiarContrasena}
        alTerminar={() => {
          setListo(true);
          setClave((c) => c + 1);
        }}
      >
        <Campo name="actual" etiqueta="Contraseña actual" type="password" autoComplete="current-password" />
        <Campo name="nueva" etiqueta="Contraseña nueva" type="password" autoComplete="new-password" ayuda="Mínimo 8 caracteres." />
        <Campo name="confirmar" etiqueta="Repite la contraseña nueva" type="password" autoComplete="new-password" />
        <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
          Cambiar contraseña
        </Boton>
      </Formulario>
    </div>
  );
}
