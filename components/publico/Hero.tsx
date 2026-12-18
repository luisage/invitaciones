import { urlConTransformacion, urlImagen, urlPosterVideo } from "@/lib/cloudinary-url";
import { enlaceWhatsappNegocio, NOMBRE_NEGOCIO } from "@/lib/negocio";

// Hero de la página pública (HU-01): video de fondo; mientras no exista, la imagen; sin ninguno,
// un fondo de color. El video va silenciado, en bucle y con póster (carga rápida en celular).

export function Hero({ video, imagen }: { video: string | null; imagen: string | null }) {
  const poster = video ? urlPosterVideo(video, 1280) : imagen ? urlImagen(imagen, 1600) : undefined;
  return (
    <section className="relative flex min-h-[80svh] items-center justify-center overflow-hidden bg-neutral-900">
      {video ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={urlConTransformacion(video, "q_auto,w_1280")}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
        />
      ) : imagen ? (
        // eslint-disable-next-line @next/next/no-img-element -- imagen ya optimizada por Cloudinary (f_auto, q_auto)
        <img
          src={urlImagen(imagen, 1600)}
          srcSet={[640, 1024, 1600, 2200].map((ancho) => `${urlImagen(imagen, ancho)} ${ancho}w`).join(", ")}
          sizes="100vw"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-rose-900 via-neutral-900 to-amber-900" aria-hidden />
      )}
      <div className="absolute inset-0 bg-black/45" aria-hidden />

      <div className="relative z-10 flex max-w-3xl flex-col items-center gap-5 px-6 py-20 text-center text-white">
        <h1 className="text-4xl leading-tight font-semibold text-balance md:text-6xl">{NOMBRE_NEGOCIO}</h1>
        <p className="max-w-xl text-lg text-white/90 md:text-xl">
          Invitaciones digitales para bodas, XV años, bautizos y todo tipo de eventos: con confirmación de asistencia,
          ubicación, música y más, listas para enviar por WhatsApp.
        </p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <a
            href="#contacto"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-6 text-base font-medium text-neutral-900 hover:bg-white/90"
          >
            Cotiza tu invitación
          </a>
          <a
            href={enlaceWhatsappNegocio("Hola, me interesa una invitación digital.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/70 px-6 text-base font-medium text-white hover:bg-white/10"
          >
            Escríbenos por WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
