import Link from "next/link";
import { NOMBRE_NEGOCIO, REDES_SOCIALES, RUTA_AVISO_PRIVACIDAD, textoDerechos } from "@/lib/negocio";

// Pie de la página pública (HU-01): redes sociales, aviso de privacidad y derechos. Los datos son
// PROVISIONALES (lib/negocio.ts) hasta que el negocio los confirme (pregunta abierta 2).

export function PiePagina({ anio }: { anio: number }) {
  return (
    <footer className="border-t border-white/10 bg-neutral-900 px-4 py-10 text-neutral-300">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 text-center text-sm md:flex-row md:justify-between md:text-left">
        <p className="font-medium text-white">{NOMBRE_NEGOCIO}</p>
        {REDES_SOCIALES.length > 0 && (
          <ul className="flex flex-wrap justify-center gap-4">
            {REDES_SOCIALES.map((red) => (
              <li key={red.url}>
                <a href={red.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-white">
                  {red.nombre}
                </a>
              </li>
            ))}
          </ul>
        )}
        <Link href={RUTA_AVISO_PRIVACIDAD} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-white">
          Aviso de privacidad
        </Link>
        <p>{textoDerechos(anio)}</p>
      </div>
    </footer>
  );
}
