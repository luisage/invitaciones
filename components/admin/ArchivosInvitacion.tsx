"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SubidaCloudinary } from "@/components/subida/SubidaCloudinary";
import { Boton } from "@/components/ui/Boton";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { eliminarArchivo } from "@/lib/acciones/archivos";
import { urlImagen, urlPosterVideo } from "@/lib/cloudinary-url";
import type { ArchivoVista } from "@/lib/consultas/invitaciones";

// Portada, carrusel y música de una invitación (HU-11). Subida directa a Cloudinary (principio
// III). Reemplazar portada, música o una imagen del carrusel borra el archivo anterior en
// Cloudinary y en la BD (registrarArchivo con reemplazaArchivoId o uso de archivo único).

type Props = {
  invitacionId: string;
  portada: ArchivoVista | null;
  carrusel: ArchivoVista[];
  musica: ArchivoVista | null;
};

function Miniatura({ archivo }: { archivo: ArchivoVista }) {
  const src = archivo.tipo === "VIDEO" ? urlPosterVideo(archivo.urlSegura, 320) : urlImagen(archivo.urlSegura, 320);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- miniatura de administración ya optimizada por Cloudinary
    <img src={src} alt="" loading="lazy" className="aspect-video w-full rounded-lg bg-neutral-100 object-cover" />
  );
}

export function ArchivosInvitacion({ invitacionId, portada, carrusel, musica }: Props) {
  const router = useRouter();
  const [porEliminar, setPorEliminar] = useState<ArchivoVista | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const recargar = () => router.refresh();

  function confirmarEliminar() {
    if (!porEliminar) return;
    iniciar(async () => {
      const resultado = await eliminarArchivo({ archivoId: porEliminar.id });
      if (resultado.ok) {
        setError(null);
        setPorEliminar(null);
        recargar();
      } else {
        setError(resultado.error);
        setPorEliminar(null);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h3 className="font-medium text-neutral-900">Portada (imagen o video)</h3>
        {portada ? (
          <div className="flex max-w-sm flex-col gap-2">
            <Miniatura archivo={portada} />
            <p className="text-sm text-neutral-600">
              {portada.tipo === "VIDEO" ? "Video" : "Imagen"} · {portada.formato.toUpperCase()}
            </p>
          </div>
        ) : (
          <p className="text-sm text-neutral-600">Sin portada.</p>
        )}
        <SubidaCloudinary
          uso="PORTADA"
          invitacionId={invitacionId}
          etiqueta={portada ? "Reemplazar portada" : "Subir portada"}
          alSubir={recargar}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="font-medium text-neutral-900">Carrusel de imágenes</h3>
        <p className="text-sm text-neutral-600">Se usa cuando el fondo de portada es «Carrusel de imágenes».</p>
        {carrusel.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {carrusel.map((imagen, indice) => (
              <li key={imagen.id} className="flex flex-col gap-2 rounded-xl border border-neutral-200 p-3">
                <Miniatura archivo={imagen} />
                <p className="text-sm text-neutral-600">Imagen {indice + 1}</p>
                <SubidaCloudinary
                  uso="CARRUSEL"
                  invitacionId={invitacionId}
                  reemplazaArchivoId={imagen.id}
                  etiqueta="Reemplazar"
                  alSubir={recargar}
                />
                <Boton variante="texto" className="self-start text-red-700" onClick={() => setPorEliminar(imagen)}>
                  Eliminar
                </Boton>
              </li>
            ))}
          </ul>
        )}
        <SubidaCloudinary uso="CARRUSEL" invitacionId={invitacionId} multiple etiqueta="Agregar imágenes" alSubir={recargar} />
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="font-medium text-neutral-900">Música de fondo</h3>
        {musica ? (
          <audio controls preload="none" src={musica.urlSegura} className="w-full max-w-md">
            Tu navegador no puede reproducir el audio.
          </audio>
        ) : (
          <p className="text-sm text-neutral-600">Sin música.</p>
        )}
        <SubidaCloudinary
          uso="MUSICA"
          invitacionId={invitacionId}
          etiqueta={musica ? "Reemplazar música" : "Subir música"}
          alSubir={recargar}
        />
        {musica && (
          <Boton variante="texto" className="self-start text-red-700" onClick={() => setPorEliminar(musica)}>
            Quitar música
          </Boton>
        )}
      </section>

      <ModalConfirmacion
        abierto={porEliminar !== null}
        titulo="¿Eliminar este archivo?"
        textoConfirmar="Eliminar"
        peligro
        pendiente={pendiente}
        alCancelar={() => setPorEliminar(null)}
        alConfirmar={confirmarEliminar}
      >
        Se borrará también de Cloudinary. Esta acción no se puede deshacer.
      </ModalConfirmacion>
    </div>
  );
}
