import type { ReactNode } from "react";
import { CarruselPortada } from "@/components/invitacion/CarruselPortada";
import { urlConTransformacion, urlImagen, urlPosterVideo } from "@/lib/cloudinary-url";
import type { ArchivoPublico } from "@/lib/consultas/invitacion-publica";
import type { TipoPortada } from "@/lib/generated/prisma/enums";

// Portada (HU-31, punto 1): imagen, video o carrusel de fondo con nombres, frase y saludo.
// Rendimiento (research R20): imagen con srcset y prioridad alta; video con póster y
// preload="metadata".

const ANCHOS = [480, 768, 1080, 1600];

export function srcSetDe(urlSegura: string) {
  return ANCHOS.map((ancho) => `${urlImagen(urlSegura, ancho)} ${ancho}w`).join(", ");
}

type Props = {
  tipoPortada: TipoPortada;
  portada: ArchivoPublico | null;
  carrusel: ArchivoPublico[];
  festejados: string;
  frase: string | null;
  /** Saludo personalizado ("Familia Pérez, tienen 4 pases reservados"). */
  saludo?: ReactNode;
};

function Fondo({ tipoPortada, portada, carrusel }: Pick<Props, "tipoPortada" | "portada" | "carrusel">) {
  if (tipoPortada === "CARRUSEL" && carrusel.length > 0) {
    return <CarruselPortada imagenes={carrusel.map((imagen) => ({ src: urlImagen(imagen.urlSegura, 1080), srcSet: srcSetDe(imagen.urlSegura) }))} />;
  }
  if (portada?.tipo === "VIDEO") {
    return (
      <video
        className="absolute inset-0 h-full w-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster={urlPosterVideo(portada.urlSegura, 1080)}
      >
        <source src={urlConTransformacion(portada.urlSegura, "q_auto,vc_auto")} />
      </video>
    );
  }
  if (portada) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- imagen de Cloudinary con srcset propio (f_auto,q_auto)
      <img
        src={urlImagen(portada.urlSegura, 1080)}
        srcSet={srcSetDe(portada.urlSegura)}
        sizes="100vw"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }
  return <div className="absolute inset-0 bg-[var(--color-secundario)]" />;
}

export function Portada(props: Props) {
  const hayFondo = props.portada !== null || (props.tipoPortada === "CARRUSEL" && props.carrusel.length > 0);
  return (
    <header className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden">
      <Fondo {...props} />
      {hayFondo && <div className="absolute inset-0 bg-black/35" aria-hidden />}
      <div
        className={`relative z-10 flex max-w-2xl flex-col items-center gap-4 px-6 py-32 text-center ${hayFondo ? "text-white" : "text-[var(--color-principal)]"}`}
      >
        <h1 className="titulo-invitacion text-5xl leading-tight break-words md:text-7xl">{props.festejados}</h1>
        {props.frase && <p className="text-lg md:text-xl">{props.frase}</p>}
        {props.saludo && <div className="mt-4 text-lg md:text-xl">{props.saludo}</div>}
      </div>
      {/* Indicador de desplazamiento (HU-31): decorativo, animado solo con CSS (globals.css). */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-3 pb-[env(safe-area-inset-bottom)] ${hayFondo ? "text-white" : "text-[var(--color-principal)]"}`}
        aria-hidden
      >
        <span className="pl-[0.25em] text-xs tracking-[0.25em] uppercase">Descubre</span>
        <span className="indicador-linea" />
      </div>
    </header>
  );
}
