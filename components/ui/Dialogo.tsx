"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Boton } from "@/components/ui/Boton";

// Ventana con <dialog> nativo para formularios (editar un registro): foco atrapado, Escape y
// botón "Cerrar". Para confirmar una acción usa ModalConfirmacion.

export function Dialogo({
  abierto,
  titulo,
  alCerrar,
  children,
}: {
  abierto: boolean;
  titulo: string;
  alCerrar: () => void;
  children: ReactNode;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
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
        alCerrar();
      }}
      aria-labelledby={idTitulo}
      className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-2xl rounded-xl p-0 shadow-xl backdrop:bg-black/50"
    >
      {abierto && (
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-2">
            <h2 id={idTitulo} className="text-lg font-semibold break-words text-neutral-900">
              {titulo}
            </h2>
            <Boton variante="texto" onClick={alCerrar}>
              Cerrar
            </Boton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
