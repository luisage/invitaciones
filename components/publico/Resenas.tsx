import type { PaginaPublica } from "@/lib/consultas/publico";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";

// Reseñas de clientes (HU-01): solo las publicadas por el administrador (HU-15).

export function Resenas({ resenas }: { resenas: PaginaPublica["resenas"] }) {
  if (resenas.length === 0) return null;
  return (
    <section id="resenas" aria-labelledby="titulo-resenas" className="bg-neutral-50 px-4 py-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <h2 id="titulo-resenas" className="text-center text-3xl font-semibold text-neutral-900">
          Lo que dicen nuestros clientes
        </h2>
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {resenas.map((resena) => (
            <li key={resena.id} className="flex flex-col gap-3 rounded-2xl bg-white p-6 shadow-sm">
              <p className="text-xl tracking-widest text-amber-500" role="img" aria-label={`${resena.calificacion} de 5 estrellas`}>
                {"★".repeat(resena.calificacion)}
                <span className="text-neutral-300">{"★".repeat(5 - resena.calificacion)}</span>
              </p>
              <blockquote className="whitespace-pre-line break-words text-neutral-800">«{resena.texto}»</blockquote>
              <p className="mt-auto text-sm font-medium text-neutral-600">
                — {resena.firma} · {ETIQUETA_TIPO_EVENTO[resena.tipoEvento]}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
