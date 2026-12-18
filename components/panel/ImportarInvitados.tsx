"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { Boton } from "@/components/ui/Boton";
import { confirmarImportacion, previsualizarImportacion } from "@/lib/acciones/importacion";
import type { ResultadoVistaPrevia } from "@/lib/excel/importar";
import { LIMITE_BYTES_IMPORTACION, mensajeSobran } from "@/lib/excel/limites";

// Importación de invitados (HU-22): plantilla → subir → vista previa → confirmar. El archivo se
// revisa en el navegador (extensión y tamaño) antes de enviarlo; el servidor lo vuelve a leer y
// validar en la vista previa y otra vez al confirmar.

type Vista = Extract<ResultadoVistaPrevia, { ok: true }>;

const ESTILO_ENLACE =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-neutral-300 bg-white px-4 text-base font-medium text-neutral-900 hover:bg-neutral-100";

export function ImportarInvitados({ invitacionId }: { invitacionId: string }) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [claveArchivo, setClaveArchivo] = useState(0);
  const [vista, setVista] = useState<Vista | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importados, setImportados] = useState<number | null>(null);
  /** Filas duplicadas que se importarán de todos modos (por defecto se omiten). */
  const [incluir, setIncluir] = useState<Set<number>>(new Set());
  const [revisando, iniciarRevision] = useTransition();
  const [importando, iniciarImportacion] = useTransition();

  function datosDelArchivo(elegido: File) {
    const datos = new FormData();
    datos.set("invitacionId", invitacionId);
    datos.set("archivo", elegido);
    return datos;
  }

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setVista(null);
    setImportados(null);
    if (!archivo) return setError("Elige un archivo .xlsx.");
    if (!archivo.name.toLowerCase().endsWith(".xlsx")) {
      return setError("El archivo debe ser un Excel (.xlsx). Descarga la plantilla y súbela con tus invitados.");
    }
    if (archivo.size > LIMITE_BYTES_IMPORTACION) return setError("El archivo pesa más de 2 MB.");

    iniciarRevision(async () => {
      const resultado = await previsualizarImportacion(datosDelArchivo(archivo));
      if (!resultado.ok) return setError(resultado.error);
      if (!resultado.datos.ok) return setError(resultado.datos.errorGeneral);
      setVista(resultado.datos);
      setIncluir(new Set());
    });
  }

  function importar() {
    if (!archivo || !vista) return;
    const datos = datosDelArchivo(archivo);
    vista.validas.filter((fila) => fila.duplicado && !incluir.has(fila.fila)).forEach((fila) => datos.append("omitir", String(fila.fila)));
    setError(null);
    iniciarImportacion(async () => {
      const resultado = await confirmarImportacion(datos);
      if (!resultado.ok) return setError(resultado.error);
      setImportados(resultado.datos.importados);
      setVista(null);
      setArchivo(null);
      setClaveArchivo((clave) => clave + 1);
    });
  }

  const aImportar = vista ? vista.validas.filter((fila) => !fila.duplicado || incluir.has(fila.fila)) : [];
  const duplicados = vista ? vista.validas.filter((fila) => fila.duplicado).length : 0;

  return (
    <div className="flex flex-col gap-6">
      <Paso numero={1} titulo="Descarga la plantilla">
        <p className="text-neutral-700">Llénala con una fila por invitado: Nombre, Pases, Teléfono (opcional) y Notas (opcional).</p>
        <a href={`/panel/${invitacionId}/invitados/plantilla.xlsx`} download className={`${ESTILO_ENLACE} self-start`}>
          Descargar plantilla (.xlsx)
        </a>
      </Paso>

      <Paso numero={2} titulo="Sube tu archivo">
        <form onSubmit={revisar} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-medium text-neutral-800">
            Archivo de Excel (.xlsx, máximo 2 MB)
            <input
              key={claveArchivo}
              type="file"
              name="archivo"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(evento) => {
                setArchivo(evento.target.files?.[0] ?? null);
                setVista(null);
                setError(null);
              }}
              className="block w-full min-h-11 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base"
            />
          </label>
          <Boton type="submit" disabled={revisando || !archivo} aria-busy={revisando || undefined}>
            {revisando ? "Revisando…" : "Revisar archivo"}
          </Boton>
        </form>
      </Paso>

      <div aria-live="polite" className="flex flex-col gap-3">
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-800">
            {error}
          </p>
        )}
        {importados !== null && (
          <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-green-800">
            Se importaron {importados} {importados === 1 ? "invitado" : "invitados"}, cada uno con su link personalizado.{" "}
            <Link href={`/panel/${invitacionId}/invitados`} className="font-medium underline underline-offset-4">
              Ver invitados
            </Link>
          </p>
        )}
      </div>

      {vista && (
        <Paso numero={3} titulo="Revisa y confirma">
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Dato titulo="Pases ya asignados" valor={`${vista.pasesActuales} / ${vista.limite}`} />
            <Dato titulo="Pases a importar" valor={String(vista.pasesAImportar)} ayuda="Todas las filas válidas, incluidas las duplicadas" />
            <Dato
              titulo="Total"
              valor={`${vista.pasesActuales + vista.pasesAImportar} / ${vista.limite}`}
              alerta={vista.sobran !== undefined}
            />
          </dl>

          {vista.sobran !== undefined && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-800">
              {mensajeSobran(vista.sobran)} No se importará nada. Quita filas del archivo y vuelve a subirlo (omitir duplicados no
              reduce el cálculo).
            </p>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="font-semibold text-neutral-900">
              Filas válidas ({vista.validas.length}){duplicados > 0 && ` · ${duplicados} con advertencia de duplicado`}
            </h3>
            {vista.validas.length === 0 ? (
              <p className="text-neutral-600">No hay filas válidas.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white">
                {vista.validas.map((fila) => (
                  <li key={fila.fila} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="min-w-0 break-words">
                      <span className="text-sm text-neutral-500">Fila {fila.fila} · </span>
                      <strong>{fila.nombre}</strong> · {fila.pases} {fila.pases === 1 ? "pase" : "pases"}
                      {fila.telefono && <span className="text-neutral-600"> · {fila.telefono}</span>}
                      {fila.duplicado && <span className="block text-sm text-amber-800">⚠ {fila.motivoDuplicado}</span>}
                    </span>
                    {fila.duplicado && (
                      <fieldset className="flex flex-wrap gap-3 text-sm">
                        <legend className="sr-only">Fila {fila.fila}: ¿importar duplicado?</legend>
                        {[
                          [false, "Omitir"],
                          [true, "Importar de todos modos"],
                        ].map(([valor, etiqueta]) => (
                          <label key={String(valor)} className="flex min-h-11 items-center gap-2">
                            <input
                              type="radio"
                              name={`duplicado-${fila.fila}`}
                              checked={incluir.has(fila.fila) === valor}
                              onChange={() =>
                                setIncluir((anterior) => {
                                  const siguiente = new Set(anterior);
                                  if (valor) siguiente.add(fila.fila);
                                  else siguiente.delete(fila.fila);
                                  return siguiente;
                                })
                              }
                              className="size-5"
                            />
                            {etiqueta as string}
                          </label>
                        ))}
                      </fieldset>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {vista.conError.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="font-semibold text-neutral-900">Filas con error ({vista.conError.length}) · no se importarán</h3>
              <ul className="flex flex-col divide-y divide-neutral-200 rounded-xl border border-red-200 bg-white">
                {vista.conError.map((fila) => (
                  <li key={fila.fila} className="px-4 py-3">
                    <span className="text-sm text-neutral-500">Fila {fila.fila}: </span>
                    <span className="text-red-800">{fila.motivos.join(" · ")}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Boton
            onClick={importar}
            disabled={importando || vista.sobran !== undefined || aImportar.length === 0}
            aria-busy={importando || undefined}
            className="sm:self-start"
          >
            {importando
              ? "Importando…"
              : `Importar ${aImportar.length} ${aImportar.length === 1 ? "invitado" : "invitados"}`}
          </Boton>
        </Paso>
      )}
    </div>
  );
}

function Paso({ numero, titulo, children }: { numero: number; titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-neutral-900">
        {numero}. {titulo}
      </h2>
      {children}
    </section>
  );
}

function Dato({ titulo, valor, ayuda, alerta = false }: { titulo: string; valor: string; ayuda?: string; alerta?: boolean }) {
  return (
    <div className="rounded-xl border border-neutral-200 p-3">
      <dt className="text-sm text-neutral-600">{titulo}</dt>
      <dd className={`text-xl font-semibold ${alerta ? "text-red-800" : "text-neutral-900"}`}>{valor}</dd>
      {ayuda && <dd className="text-xs text-neutral-500">{ayuda}</dd>}
    </div>
  );
}
