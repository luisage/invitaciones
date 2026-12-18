"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SubidaCloudinary } from "@/components/subida/SubidaCloudinary";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { eliminarArchivo } from "@/lib/acciones/archivos";
import type { GaleriaDelPanel } from "@/lib/consultas/galeria";
import { urlImagen } from "@/lib/cloudinary-url";
import { limiteEnMb } from "@/lib/reglas/archivos";

// Galería del cliente (HU-26): agregar y eliminar imágenes. El navegador prevalida formato y
// tamaño, sube directo a Cloudinary y el servidor verifica y aplica el tope de 30. Eliminar pide
// confirmación y borra también en Cloudinary.

type Imagen = GaleriaDelPanel["imagenes"][number];

function tamano(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function GaleriaCliente({ invitacionId, seccionEncendida, soloLectura, maximo, imagenes }: GaleriaDelPanel) {
  const router = useRouter();
  const [porEliminar, setPorEliminar] = useState<{ imagen: Imagen; numero: number } | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);
  const [pendiente, iniciar] = useTransition();
  const llena = imagenes.length >= maximo;

  function confirmarEliminar() {
    if (!porEliminar) return;
    const { numero } = porEliminar;
    iniciar(async () => {
      const resultado = await eliminarArchivo({ archivoId: porEliminar.imagen.id });
      setPorEliminar(null);
      setAviso(resultado.ok ? { texto: `Imagen ${numero} eliminada.` } : { texto: resultado.error, error: true });
      if (resultado.ok) router.refresh();
    });
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-neutral-700">
          Imágenes de la sección Galería de tu invitación. JPG, PNG, WEBP o HEIC de hasta {limiteEnMb("IMAGEN")} MB cada una.
        </p>
        {!seccionEncendida && (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">
            La sección Galería está apagada en la invitación: tus imágenes se verán cuando el negocio la encienda.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-lg font-semibold text-neutral-900">
          {imagenes.length} / {maximo} imágenes
        </p>
        {!soloLectura &&
          (llena ? (
            <p role="status" className="text-neutral-700">
              La galería está llena. Elimina una imagen para agregar otra.
            </p>
          ) : (
            <SubidaCloudinary
              uso="GALERIA"
              invitacionId={invitacionId}
              multiple
              etiqueta="Agregar imágenes"
              alSubir={() => {
                setAviso(null);
                router.refresh();
              }}
            />
          ))}
      </div>

      <div aria-live="polite">
        {aviso && (
          <p role={aviso.error ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${aviso.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}>
            {aviso.texto}
          </p>
        )}
      </div>

      {imagenes.length === 0 ? (
        <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-600">Aún no hay imágenes en la galería.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {imagenes.map((imagen, indice) => (
            <li key={imagen.id} className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada por Cloudinary (f_auto, q_auto, ancho limitado) */}
              <img
                src={urlImagen(imagen.urlSegura, 400)}
                alt={`Imagen ${indice + 1} de la galería`}
                loading="lazy"
                className="aspect-square w-full rounded-lg bg-neutral-100 object-cover"
              />
              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-xs text-neutral-600">
                  {imagen.formato.toUpperCase()} · {tamano(imagen.bytes)}
                </span>
                {!soloLectura && (
                  <button
                    type="button"
                    onClick={() => setPorEliminar({ imagen, numero: indice + 1 })}
                    aria-label={`Eliminar la imagen ${indice + 1}`}
                    className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-red-800 hover:bg-red-50"
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ModalConfirmacion
        abierto={porEliminar !== null}
        titulo="¿Eliminar esta imagen?"
        textoConfirmar="Eliminar"
        peligro
        pendiente={pendiente}
        alCancelar={() => setPorEliminar(null)}
        alConfirmar={confirmarEliminar}
      >
        La imagen {porEliminar?.numero} se quitará de la galería de tu invitación. Esta acción no se puede deshacer.
      </ModalConfirmacion>
    </section>
  );
}
