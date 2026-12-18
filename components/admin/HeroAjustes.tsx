"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SubidaCloudinary } from "@/components/subida/SubidaCloudinary";
import { Boton } from "@/components/ui/Boton";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { eliminarArchivo } from "@/lib/acciones/archivos";
import { urlImagen, urlPosterVideo } from "@/lib/cloudinary-url";

// Hero de la página pública (HU-01): video de fondo e imagen de respaldo. Subir uno nuevo
// reemplaza al anterior y lo borra en Cloudinary (registrarArchivo, T035). Quitar el video deja
// la imagen.

type ArchivoHero = { id: string; urlSegura: string; formato: string } | null;

export function HeroAjustes({ imagen, video }: { imagen: ArchivoHero; video: ArchivoHero }) {
  const router = useRouter();
  const [quitando, setQuitando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  function quitarVideo() {
    if (!video) return;
    iniciar(async () => {
      const resultado = await eliminarArchivo({ archivoId: video.id });
      setQuitando(false);
      if (resultado.ok) router.refresh();
      else setError(resultado.error);
    });
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 md:col-span-2">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <h3 className="font-medium text-neutral-900">Video de fondo</h3>
        {video ? (
          // eslint-disable-next-line @next/next/no-img-element -- póster generado por Cloudinary
          <img src={urlPosterVideo(video.urlSegura, 480)} alt="Póster del video del hero" className="aspect-video w-full rounded-lg bg-neutral-100 object-cover" />
        ) : (
          <p className="text-sm text-neutral-600">Sin video: se muestra la imagen de respaldo.</p>
        )}
        <div className="flex flex-wrap gap-2">
          <SubidaCloudinary uso="HERO_VIDEO" etiqueta={video ? "Reemplazar video" : "Subir video"} alSubir={() => router.refresh()} />
          {video && (
            <Boton variante="secundario" className="text-red-800" onClick={() => setQuitando(true)}>
              Quitar video
            </Boton>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <h3 className="font-medium text-neutral-900">Imagen de respaldo</h3>
        {imagen ? (
          // eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada por Cloudinary
          <img src={urlImagen(imagen.urlSegura, 480)} alt="Imagen del hero" className="aspect-video w-full rounded-lg bg-neutral-100 object-cover" />
        ) : (
          <p className="text-sm text-neutral-600">Sin imagen: se muestra un fondo de color.</p>
        )}
        <SubidaCloudinary uso="HERO_IMAGEN" etiqueta={imagen ? "Reemplazar imagen" : "Subir imagen"} alSubir={() => router.refresh()} />
      </div>
      <ModalConfirmacion
        abierto={quitando}
        titulo="¿Quitar el video del hero?"
        textoConfirmar="Quitar video"
        peligro
        pendiente={pendiente}
        alCancelar={() => setQuitando(false)}
        alConfirmar={quitarVideo}
      >
        Se borrará el video y la página mostrará la imagen de respaldo.
      </ModalConfirmacion>
    </div>
  );
}
