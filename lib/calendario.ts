import { formatoCalendarioUtc, ZONA } from "@/lib/fechas";

// "Agregar a mi calendario" (HU-31, research R11): Google Calendar y archivo .ics. Solo la
// fiesta (`fechaEvento`); la ceremonia y el itinerario no se agregan. Instantes en UTC (`Z`) con
// la zona de CDMX como referencia, para que cualquier calendario muestre la hora correcta.

export const DURACION_EVENTO_HORAS = 5;

export type DatosCalendario = {
  /** Identificador estable del evento (p. ej. el slug). */
  uid: string;
  titulo: string;
  inicio: Date;
  lugar?: string | null;
  descripcion?: string | null;
};

function fin(inicio: Date): Date {
  return new Date(inicio.getTime() + DURACION_EVENTO_HORAS * 60 * 60 * 1000);
}

export function enlaceGoogleCalendar(datos: DatosCalendario): string {
  const parametros = new URLSearchParams({
    action: "TEMPLATE",
    text: datos.titulo,
    dates: `${formatoCalendarioUtc(datos.inicio)}/${formatoCalendarioUtc(fin(datos.inicio))}`,
    ctz: ZONA,
  });
  if (datos.lugar) parametros.set("location", datos.lugar);
  if (datos.descripcion) parametros.set("details", datos.descripcion);
  return `https://calendar.google.com/calendar/render?${parametros.toString()}`;
}

/** Escapa texto según RFC 5545 (barra invertida, punto y coma, coma y saltos de línea). */
function escaparIcs(texto: string): string {
  return texto
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Pliega líneas de más de 75 caracteres (RFC 5545 §3.1). */
function plegar(linea: string): string {
  const partes: string[] = [];
  let resto = linea;
  while (resto.length > 75) {
    partes.push(resto.slice(0, 75));
    resto = ` ${resto.slice(75)}`;
  }
  partes.push(resto);
  return partes.join("\r\n");
}

export function generarIcs(datos: DatosCalendario, ahora: Date = new Date()): string {
  const lineas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Invitaciones digitales//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-TIMEZONE:${ZONA}`,
    "BEGIN:VEVENT",
    `UID:${datos.uid}@invitaciones`,
    `DTSTAMP:${formatoCalendarioUtc(ahora)}`,
    `DTSTART:${formatoCalendarioUtc(datos.inicio)}`,
    `DTEND:${formatoCalendarioUtc(fin(datos.inicio))}`,
    `SUMMARY:${escaparIcs(datos.titulo)}`,
    ...(datos.lugar ? [`LOCATION:${escaparIcs(datos.lugar)}`] : []),
    ...(datos.descripcion ? [`DESCRIPTION:${escaparIcs(datos.descripcion)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lineas.map(plegar).join("\r\n")}\r\n`;
}
