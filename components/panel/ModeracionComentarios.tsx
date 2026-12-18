"use client";

import { useState, useTransition } from "react";
import { Boton } from "@/components/ui/Boton";
import { moderarComentario } from "@/lib/acciones/comentarios";
import type { ComentarioDelPanel, ComentariosDelPanel } from "@/lib/consultas/comentarios";

// Moderación de comentarios (HU-25, RN-11). Cada invitado tiene como máximo un comentario, el que
// escribió al confirmar. Con visibilidad pública: aprobar (se muestra en la invitación) u ocultar,
// y cambiar la decisión después. Con visibilidad privada: solo lectura.

const ETIQUETA_ESTADO = { PENDIENTE: "Pendiente", APROBADO: "Aprobado", OCULTO: "Oculto" } as const;
const COLOR_ESTADO = {
  PENDIENTE: "bg-amber-100 text-amber-900",
  APROBADO: "bg-green-100 text-green-900",
  OCULTO: "bg-neutral-200 text-neutral-800",
} as const;

export function ModeracionComentarios({ publicos, seccionEncendida, soloLectura, comentarios }: ComentariosDelPanel) {
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);
  const conteo = (estado: ComentarioDelPanel["estado"]) => comentarios.filter((c) => c.estado === estado).length;

  return (
    <section className="flex flex-col gap-4">
      {!publicos ? (
        <p className="rounded-lg bg-neutral-100 px-3 py-2 text-neutral-800">
          Los comentarios de esta invitación son <strong>privados</strong>: solo tú los lees y nunca se muestran en la
          invitación.
        </p>
      ) : (
        <>
          <p className="text-neutral-700">
            Los comentarios son <strong>públicos</strong>: cada uno se muestra en la invitación solo cuando lo apruebas. Si
            el invitado lo edita, vuelve a quedar pendiente.
          </p>
          {!seccionEncendida && (
            <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
              La sección Comentarios está apagada en la invitación: la lista no se muestra a los invitados, pero puedes
              aprobar u ocultar desde aquí y se verá cuando se encienda.
            </p>
          )}
        </>
      )}

      <div aria-live="polite">
        {aviso && (
          <p role={aviso.error ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${aviso.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}>
            {aviso.texto}
          </p>
        )}
      </div>

      <h2 className="text-lg font-semibold text-neutral-900">
        Comentarios <span className="font-normal text-neutral-600">({comentarios.length})</span>
        {publicos && comentarios.length > 0 && (
          <span className="block text-sm font-normal text-neutral-600">
            {conteo("PENDIENTE")} pendientes · {conteo("APROBADO")} aprobados · {conteo("OCULTO")} ocultos
          </span>
        )}
      </h2>

      {comentarios.length === 0 ? (
        <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-600">
          Aún no hay comentarios. Los invitados pueden dejar uno al confirmar su asistencia.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {comentarios.map((comentario) => (
            <TarjetaComentario
              key={`${comentario.confirmacionId}-${comentario.version}`}
              comentario={comentario}
              moderable={publicos && !soloLectura}
              seccionEncendida={seccionEncendida}
              mostrarEstado={publicos}
              alResultado={setAviso}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function TarjetaComentario({
  comentario,
  moderable,
  seccionEncendida,
  mostrarEstado,
  alResultado,
}: {
  comentario: ComentarioDelPanel;
  moderable: boolean;
  seccionEncendida: boolean;
  mostrarEstado: boolean;
  alResultado: (aviso: { texto: string; error?: boolean }) => void;
}) {
  const [pendiente, iniciar] = useTransition();

  function moderar(estado: "APROBADO" | "OCULTO") {
    iniciar(async () => {
      const resultado = await moderarComentario({ confirmacionId: comentario.confirmacionId, estado, version: comentario.version });
      alResultado(
        resultado.ok
          ? {
              texto:
                estado === "OCULTO"
                  ? `Comentario de ${comentario.firma} oculto.`
                  : seccionEncendida
                    ? `Comentario de ${comentario.firma} aprobado: ya se muestra en la invitación.`
                    : `Comentario de ${comentario.firma} aprobado: se mostrará cuando se encienda la sección Comentarios.`,
            }
          : { texto: resultado.error, error: true },
      );
    });
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-neutral-900">{comentario.firma}</p>
        {mostrarEstado && (
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${COLOR_ESTADO[comentario.estado]}`}>
            {ETIQUETA_ESTADO[comentario.estado]}
          </span>
        )}
      </div>
      <blockquote className="whitespace-pre-line break-words text-neutral-800">«{comentario.texto}»</blockquote>
      <p className="text-sm text-neutral-600">
        {comentario.respuesta}
        {comentario.modificado && ` · ${comentario.modificado}`}
      </p>
      {moderable && (
        <div className="flex flex-wrap gap-2">
          {comentario.estado !== "APROBADO" && (
            <Boton onClick={() => moderar("APROBADO")} disabled={pendiente} aria-label={`Aprobar el comentario de ${comentario.firma}`}>
              Aprobar
            </Boton>
          )}
          {comentario.estado !== "OCULTO" && (
            <Boton variante="secundario" onClick={() => moderar("OCULTO")} disabled={pendiente} aria-label={`Ocultar el comentario de ${comentario.firma}`}>
              Ocultar
            </Boton>
          )}
        </div>
      )}
    </li>
  );
}
