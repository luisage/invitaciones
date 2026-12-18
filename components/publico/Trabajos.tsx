import { urlImagen } from "@/lib/cloudinary-url";
import type { PaginaPublica } from "@/lib/consultas/publico";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";

// Trabajos realizados (HU-01, HU-15): imagen, título, tipo de evento y link opcional.

export function Trabajos({ trabajos }: { trabajos: PaginaPublica["trabajos"] }) {
  if (trabajos.length === 0) return null;
  return (
    <section id="trabajos" aria-labelledby="titulo-trabajos" className="bg-white px-4 py-16">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <h2 id="titulo-trabajos" className="text-center text-3xl font-semibold text-neutral-900">
          Trabajos realizados
        </h2>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {trabajos.map((trabajo) => (
            <li key={trabajo.id} className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element -- imagen ya optimizada por Cloudinary (f_auto, q_auto) */}
              <img
                src={urlImagen(trabajo.imagen, 800)}
                srcSet={[400, 800, 1200].map((ancho) => `${urlImagen(trabajo.imagen, ancho)} ${ancho}w`).join(", ")}
                sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
                alt={trabajo.titulo}
                loading="lazy"
                width={trabajo.ancho ?? 800}
                height={trabajo.alto ?? 600}
                className="aspect-[4/3] w-full bg-neutral-100 object-cover"
              />
              <div className="flex flex-1 flex-col gap-1 p-4">
                <p className="text-sm text-neutral-600">{ETIQUETA_TIPO_EVENTO[trabajo.tipoEvento]}</p>
                <h3 className="text-lg font-semibold break-words text-neutral-900">{trabajo.titulo}</h3>
                {trabajo.url && (
                  <a
                    href={trabajo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto inline-flex min-h-11 items-center self-start text-base font-medium text-rose-800 underline-offset-4 hover:underline"
                  >
                    Ver invitación
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
