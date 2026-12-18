"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Boton } from "@/components/ui/Boton";

// Confirmación con <dialog> nativo (sin window.confirm): accesible, con foco atrapado y Escape.

type Props = {
  abierto: boolean;
  titulo: string;
  children?: ReactNode;
  textoConfirmar?: string;
  textoCancelar?: string;
  peligro?: boolean;
  pendiente?: boolean;
  alConfirmar: () => void;
  alCancelar: () => void;
};

export function ModalConfirmacion({
  abierto,
  titulo,
  children,
  textoConfirmar = "Confirmar",
  textoCancelar = "Cancelar",
  peligro = false,
  pendiente = false,
  alConfirmar,
  alCancelar,
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  // Id único: puede haber varios modales en la misma página (p. ej. uno por fila).
  const idTitulo = useId();

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (abierto && !elemento.open) elemento.showModal();
    if (!abierto && elemento.open) elemento.close();
  }, [abierto]);

  return (
    <dialog
      ref={dialogo}
      onCancel={(evento) => {
        evento.preventDefault();
        alCancelar();
      }}
      aria-labelledby={idTitulo}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl p-0 shadow-xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4 p-5">
        <h2 id={idTitulo} className="text-lg font-semibold text-neutral-900">
          {titulo}
        </h2>
        {children && <div className="text-base text-neutral-700">{children}</div>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Boton variante="secundario" onClick={alCancelar} disabled={pendiente}>
            {textoCancelar}
          </Boton>
          <Boton variante={peligro ? "peligro" : "primario"} onClick={alConfirmar} disabled={pendiente} aria-busy={pendiente || undefined}>
            {textoConfirmar}
          </Boton>
        </div>
      </div>
    </dialog>
  );
}
