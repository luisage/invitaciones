import type { ReactNode } from "react";
import { Seccion } from "@/components/invitacion/Seccion";

// Comentarios de los invitados (HU-31 punto 11, RN-11). La invitación la incluye solo si
// `secComentarios` está activa y la visibilidad es pública; la consulta solo entrega los
// APROBADOS, firmados con el nombre del invitado (lib/consultas/invitacion-publica.ts).

export function ListaComentarios({
  comentarios,
  leyenda,
}: {
  comentarios: { firma: string; texto: string }[];
  /** P. ej. la leyenda "Vista previa". */
  leyenda?: ReactNode;
}) {
  return (
    <Seccion titulo="Comentarios" id="comentarios">
      {leyenda}
      {comentarios.length === 0 ? (
        <p className="text-neutral-600">Aún no hay comentarios. Puedes dejar el tuyo al confirmar tu asistencia.</p>
      ) : (
        <ul className="flex w-full flex-col gap-3 text-left">
          {comentarios.map((comentario, indice) => (
            <li key={indice} className="rounded-2xl bg-[var(--color-secundario)] px-5 py-4">
              <p className="whitespace-pre-line break-words">{comentario.texto}</p>
              <p className="mt-2 text-sm font-medium text-neutral-700">— {comentario.firma}</p>
            </li>
          ))}
        </ul>
      )}
    </Seccion>
  );
}
