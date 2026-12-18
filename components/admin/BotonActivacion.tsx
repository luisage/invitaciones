"use client";

import { useState, useTransition } from "react";
import { Boton } from "@/components/ui/Boton";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { activarInvitacion, desactivarInvitacion } from "@/lib/acciones/invitaciones";

// Activar / desactivar una invitación (HU-12). Desactivar pide confirmación porque retira la
// invitación a los invitados; no existe opción de eliminar (RN-13).

export function BotonActivacion({
  invitacionId,
  festejados,
  activa,
  vencida,
}: {
  invitacionId: string;
  festejados: string;
  activa: boolean;
  /** Ya pasó su desactivación automática: al activarla queda activa hasta desactivarla a mano. */
  vencida: boolean;
}) {
  const [confirmando, setConfirmando] = useState<"activar" | "desactivar" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  function ejecutar(accion: "activar" | "desactivar") {
    setError(null);
    iniciar(async () => {
      const resultado = await (accion === "activar" ? activarInvitacion : desactivarInvitacion)({ invitacionId });
      setConfirmando(null);
      if (!resultado.ok) setError(resultado.error);
    });
  }

  return (
    <>
      {activa ? (
        <Boton variante="peligro" className="text-sm" onClick={() => setConfirmando("desactivar")} disabled={pendiente}>
          Desactivar
        </Boton>
      ) : (
        <Boton
          variante="secundario"
          className="text-sm"
          onClick={() => (vencida ? setConfirmando("activar") : ejecutar("activar"))}
          disabled={pendiente}
          aria-busy={pendiente || undefined}
        >
          {pendiente ? "Activando…" : "Activar"}
        </Boton>
      )}
      {error && (
        <p role="alert" className="w-full text-sm text-red-700">
          {error}
        </p>
      )}
      <ModalConfirmacion
        abierto={confirmando !== null}
        titulo={confirmando === "desactivar" ? `¿Desactivar la invitación de ${festejados}?` : `¿Reactivar la invitación de ${festejados}?`}
        textoConfirmar={confirmando === "desactivar" ? "Desactivar" : "Reactivar"}
        peligro={confirmando === "desactivar"}
        pendiente={pendiente}
        alCancelar={() => setConfirmando(null)}
        alConfirmar={() => confirmando && ejecutar(confirmando)}
      >
        {confirmando === "desactivar"
          ? "Los invitados verán «Esta invitación ya no está disponible» y el cliente solo podrá consultar su panel. Puedes volver a activarla cuando quieras; no se elimina nada."
          : "Su desactivación automática ya pasó: quedará activa hasta que la desactives manualmente."}
      </ModalConfirmacion>
    </>
  );
}
