import { EnlaceBoton, Seccion } from "@/components/invitacion/Seccion";
import { srcSetDe } from "@/components/invitacion/Portada";
import { enlaceGoogleCalendar } from "@/lib/calendario";
import { urlImagen } from "@/lib/cloudinary-url";
import type { ArchivoPublico } from "@/lib/consultas/invitacion-publica";
import { formatearDia, formatearDiaCortoYHora, formatearFechaLarga, formatearHora } from "@/lib/fechas";
import { MapaDiferido } from "@/components/invitacion/MapaDiferido";

// Secciones de contenido de la invitación (HU-31 puntos 3–9). Todas son Server Components; solo
// se renderizan si están activas (lo decide Invitacion.tsx), sin dejar huecos.

/** 3. Fecha y hora del evento + "Agregar a mi calendario" (Google Calendar y .ics). */
export function FechaEvento({
  slug,
  fechaEvento,
  titulo,
  lugar,
}: {
  slug: string;
  fechaEvento: Date;
  titulo: string;
  lugar: string | null;
}) {
  const google = enlaceGoogleCalendar({ uid: slug, titulo, inicio: fechaEvento, lugar });
  return (
    <Seccion titulo="Fecha">
      <p className="text-xl capitalize-first md:text-2xl">{formatearFechaLarga(fechaEvento)}</p>
      <div className="flex flex-col items-center gap-2">
        <p className="text-sm font-medium text-neutral-700">Agregar a mi calendario</p>
        <div className="flex flex-wrap justify-center gap-2">
          <EnlaceBoton href={google}>Google Calendar</EnlaceBoton>
          <EnlaceBoton href={`/i/${slug}/evento.ics`} externo={false}>
            Apple / Outlook (.ics)
          </EnlaceBoton>
        </div>
      </div>
    </Seccion>
  );
}

function urlMapaEmbebido(lugar: string, direccion: string) {
  return `https://www.google.com/maps?q=${encodeURIComponent([lugar, direccion].filter(Boolean).join(", "))}&output=embed`;
}

/** 4 y 5. Ceremonia y fiesta: lugar, dirección, fecha y hora, mapa diferido y "Cómo llegar". */
export function Ubicacion({
  titulo,
  lugar,
  direccion,
  mapsUrl,
  fechaHora,
}: {
  titulo: string;
  lugar: string;
  direccion: string;
  mapsUrl: string;
  fechaHora: Date;
}) {
  return (
    <Seccion titulo={titulo}>
      <div className="flex flex-col gap-1">
        <p className="text-xl font-medium">{lugar}</p>
        {direccion && <p className="text-neutral-700">{direccion}</p>}
        <p className="text-neutral-800">
          <span className="capitalize-first inline-block">{formatearDia(fechaHora)}</span> · {formatearHora(fechaHora)}
        </p>
      </div>
      <MapaDiferido titulo={`Mapa: ${lugar}`} src={urlMapaEmbebido(lugar, direccion)} />
      {mapsUrl && <EnlaceBoton href={mapsUrl}>Cómo llegar</EnlaceBoton>}
    </Seccion>
  );
}

/** 6. Itinerario ordenado por fecha y hora (cada momento con su propia fecha, RN-15). */
export function Itinerario({ momentos }: { momentos: { nombre: string; fechaHora: Date }[] }) {
  return (
    <Seccion titulo="Itinerario">
      <ol className="flex w-full flex-col gap-3 text-left">
        {momentos.map((momento, indice) => (
          <li key={`${indice}-${momento.nombre}`} className="flex gap-4 rounded-xl bg-[var(--color-secundario)] px-4 py-3">
            <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-[var(--color-principal)]" aria-hidden />
            <span className="flex flex-col">
              <span className="font-medium">{momento.nombre}</span>
              <span className="capitalize-first text-sm text-neutral-700">{formatearDiaCortoYHora(momento.fechaHora)}</span>
            </span>
          </li>
        ))}
      </ol>
    </Seccion>
  );
}

/** 7. Código de vestimenta. */
export function Vestimenta({ texto }: { texto: string }) {
  return (
    <Seccion titulo="Código de vestimenta">
      <p className="text-lg whitespace-pre-line">{texto}</p>
    </Seccion>
  );
}

/** 8. Galería (carga diferida). */
export function Galeria({ imagenes }: { imagenes: ArchivoPublico[] }) {
  if (imagenes.length === 0) return null;
  return (
    <Seccion titulo="Galería" className="max-w-4xl">
      <ul className="grid w-full grid-cols-2 gap-2 md:grid-cols-3">
        {imagenes.map((imagen) => (
          <li key={imagen.urlSegura}>
            <a href={urlImagen(imagen.urlSegura, 1600)} target="_blank" rel="noopener noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- imagen de Cloudinary con srcset propio */}
              <img
                src={urlImagen(imagen.urlSegura, 480)}
                srcSet={srcSetDe(imagen.urlSegura)}
                sizes="(min-width: 768px) 33vw, 50vw"
                alt=""
                loading="lazy"
                className="aspect-square w-full rounded-xl object-cover"
              />
            </a>
          </li>
        ))}
      </ul>
    </Seccion>
  );
}

/** 9. Mesa de regalos: links de tiendas y datos de transferencia opcionales. */
export function Regalos({ regalos, datosTransferencia }: { regalos: { tienda: string; url: string }[]; datosTransferencia: string | null }) {
  return (
    <Seccion titulo="Mesa de regalos">
      {regalos.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {regalos.map((regalo) => (
            <EnlaceBoton key={regalo.url} href={regalo.url}>
              {regalo.tienda}
            </EnlaceBoton>
          ))}
        </div>
      )}
      {datosTransferencia && (
        <div className="w-full rounded-xl bg-[var(--color-secundario)] px-4 py-3">
          <p className="mb-1 text-sm font-medium text-neutral-700">Transferencia</p>
          <p className="whitespace-pre-line break-words">{datosTransferencia}</p>
        </div>
      )}
    </Seccion>
  );
}
