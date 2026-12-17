import type { Key, ReactNode } from "react";

// Tabla en tablet y PC (≥ 768 px, con scroll horizontal intencional si no cabe) y tarjetas en
// celular, para que ninguna pantalla tenga desborde (principio IV).

export type Columna<F> = {
  titulo: string;
  celda: (fila: F) => ReactNode;
  /** Se oculta en las tarjetas de celular (p. ej. acciones que ya van en otra parte). */
  soloTabla?: boolean;
  alineacion?: "izquierda" | "derecha";
};

type Props<F> = {
  filas: F[];
  columnas: Columna<F>[];
  clave: (fila: F) => Key;
  /** Contenido destacado de la tarjeta en celular (p. ej. el nombre). */
  tituloTarjeta?: (fila: F) => ReactNode;
  /** Acciones al pie de cada tarjeta en celular. */
  accionesTarjeta?: (fila: F) => ReactNode;
  vacio?: ReactNode;
};

export function TablaResponsiva<F>({ filas, columnas, clave, tituloTarjeta, accionesTarjeta, vacio }: Props<F>) {
  if (filas.length === 0) {
    return <p className="py-6 text-center text-neutral-600">{vacio ?? "No hay registros."}</p>;
  }

  return (
    <>
      <ul className="flex flex-col gap-3 md:hidden">
        {filas.map((fila) => (
          <li key={clave(fila)} className="rounded-xl border border-neutral-200 bg-white p-4">
            {tituloTarjeta && <div className="mb-2 font-semibold text-neutral-900">{tituloTarjeta(fila)}</div>}
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {columnas
                .filter((columna) => !columna.soloTabla)
                .map((columna) => (
                  <div key={columna.titulo} className="contents">
                    <dt className="text-neutral-600">{columna.titulo}</dt>
                    <dd className="min-w-0 break-words text-neutral-900">{columna.celda(fila)}</dd>
                  </div>
                ))}
            </dl>
            {accionesTarjeta && <div className="mt-3 flex flex-wrap gap-2">{accionesTarjeta(fila)}</div>}
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-neutral-200 md:block">
        <table className="w-full border-collapse bg-white text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-700">
            <tr>
              {columnas.map((columna) => (
                <th
                  key={columna.titulo}
                  scope="col"
                  className={`px-4 py-3 font-medium ${columna.alineacion === "derecha" ? "text-right" : ""}`}
                >
                  {columna.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => (
              <tr key={clave(fila)} className="border-t border-neutral-200">
                {columnas.map((columna) => (
                  <td
                    key={columna.titulo}
                    className={`px-4 py-3 align-top text-neutral-900 ${columna.alineacion === "derecha" ? "text-right" : ""}`}
                  >
                    {columna.celda(fila)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
