"use client";

import { useState } from "react";
import { Boton } from "@/components/ui/Boton";
import { Campo, CampoArea } from "@/components/ui/Campo";
import { Formulario } from "@/components/ui/Formulario";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { cambiarEstadoCliente, crearCliente, editarCliente, resetearContrasena } from "@/lib/acciones/clientes";
import {
  esquemaCrearCliente,
  esquemaEditarCliente,
  esquemaEstadoCliente,
  esquemaResetearContrasena,
} from "@/lib/validacion/clientes";

// Formularios de clientes (HU-10). Cada uno valida con su esquema en el navegador y la acción
// vuelve a validar con el mismo esquema en el servidor (principio V).

type DatosCliente = {
  id: string;
  nombreCompleto: string;
  telefono: string;
  correo: string | null;
  notas: string | null;
};

function CamposDatosCliente({ cliente }: { cliente?: DatosCliente }) {
  return (
    <>
      <Campo name="nombreCompleto" etiqueta="Nombre completo" defaultValue={cliente?.nombreCompleto} autoComplete="off" />
      <Campo
        name="telefono"
        etiqueta="Teléfono"
        type="tel"
        inputMode="numeric"
        ayuda="10 dígitos"
        defaultValue={cliente?.telefono}
      />
      <Campo name="correo" etiqueta="Correo (opcional)" type="email" defaultValue={cliente?.correo ?? ""} />
      <CampoArea name="notas" etiqueta="Notas (opcional)" defaultValue={cliente?.notas ?? ""} />
    </>
  );
}

const AYUDA_CONTRASENA = "Mínimo 8 caracteres.";

export function FormularioNuevoCliente() {
  return (
    <Formulario esquema={esquemaCrearCliente} accion={crearCliente}>
      <CamposDatosCliente />
      <fieldset className="flex flex-col gap-4 rounded-xl border border-neutral-200 p-4">
        <legend className="px-1 text-sm font-medium text-neutral-800">Acceso al panel</legend>
        <Campo
          name="usuario"
          etiqueta="Usuario"
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="off"
          ayuda="Minúsculas, sin espacios ni acentos."
        />
        <Campo name="contrasena" etiqueta="Contraseña inicial" type="text" autoComplete="new-password" ayuda={AYUDA_CONTRASENA} />
      </fieldset>
      <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
        Crear cliente
      </Boton>
    </Formulario>
  );
}

export function FormularioEditarCliente({ cliente }: { cliente: DatosCliente }) {
  return (
    <Formulario esquema={esquemaEditarCliente} accion={editarCliente} mensajeExito="Datos guardados.">
      <input type="hidden" name="clienteId" value={cliente.id} />
      <CamposDatosCliente cliente={cliente} />
      <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
        Guardar cambios
      </Boton>
    </Formulario>
  );
}

export function FormularioResetearContrasena({ clienteId }: { clienteId: string }) {
  return (
    <Formulario
      esquema={esquemaResetearContrasena}
      accion={resetearContrasena}
      mensajeExito="Contraseña actualizada. Se cerraron las sesiones abiertas del cliente."
    >
      <input type="hidden" name="clienteId" value={clienteId} />
      <Campo name="nueva" etiqueta="Nueva contraseña" type="text" autoComplete="new-password" ayuda={AYUDA_CONTRASENA} />
      <Boton type="submit" variante="secundario" textoPendiente="Guardando…" className="sm:self-start">
        Resetear contraseña
      </Boton>
    </Formulario>
  );
}

/** Activar/desactivar: desactivar pide confirmación porque cierra sus sesiones. */
export function CambioEstadoCliente({ clienteId, activo }: { clienteId: string; activo: boolean }) {
  const [confirmando, setConfirmando] = useState(false);
  const formularioId = `estado-${clienteId}`;

  return (
    <Formulario esquema={esquemaEstadoCliente} accion={cambiarEstadoCliente} alTerminar={() => setConfirmando(false)}>
      <div id={formularioId} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input type="hidden" name="clienteId" value={clienteId} />
        {!activo && <input type="hidden" name="activo" value="on" />}
        <p className="text-neutral-800">
          Estado:{" "}
          <span className={activo ? "font-medium text-green-800" : "font-medium text-red-800"}>
            {activo ? "Activo" : "Desactivado"}
          </span>
        </p>
        {activo ? (
          <Boton variante="peligro" onClick={() => setConfirmando(true)}>
            Desactivar cliente
          </Boton>
        ) : (
          <Boton type="submit" textoPendiente="Activando…">
            Activar cliente
          </Boton>
        )}
      </div>
      <ModalConfirmacion
        abierto={confirmando}
        titulo="¿Desactivar a este cliente?"
        textoConfirmar="Desactivar"
        peligro
        alCancelar={() => setConfirmando(false)}
        alConfirmar={() => {
          const formulario = document.getElementById(formularioId)?.closest("form");
          formulario?.requestSubmit();
        }}
      >
        No podrá iniciar sesión y se cerrarán sus sesiones abiertas. Puedes volver a activarlo después.
      </ModalConfirmacion>
    </Formulario>
  );
}
