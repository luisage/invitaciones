import { TZDate } from "@date-fns/tz";
import { addDays, format } from "date-fns";
import { es } from "date-fns/locale";

// ÚNICO módulo de zona horaria (principio II). Toda conversión entre UTC y la hora de CDMX pasa
// por aquí; ningún otro archivo crea fechas a partir de componentes ni usa offsets fijos.
// En BD todo se guarda en UTC; lo que se captura o se muestra está en hora de CDMX.

export const ZONA = "America/Mexico_City";

/** Día de CDMX como texto `YYYY-MM-DD`; se compara directamente como cadena. */
export type ClaveDia = string;

const PATRON_FECHA_HORA = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const PATRON_DIA = /^(\d{4})-(\d{2})-(\d{2})$/;

function construirEnCdmx(
  anio: number,
  mes: number,
  dia: number,
  hora: number,
  minuto: number,
  original: string,
): Date {
  const fecha = new TZDate(anio, mes - 1, dia, hora, minuto, ZONA);
  const coincide =
    fecha.getFullYear() === anio &&
    fecha.getMonth() === mes - 1 &&
    fecha.getDate() === dia &&
    fecha.getHours() === hora &&
    fecha.getMinutes() === minuto;
  if (!coincide) {
    throw new RangeError(`Fecha inválida: ${original}`);
  }
  return new Date(fecha.getTime());
}

/** `YYYY-MM-DDTHH:mm` capturado en CDMX (input datetime-local) → instante UTC. */
export function cdmxLocalAUtc(fechaHoraLocal: string): Date {
  const partes = PATRON_FECHA_HORA.exec(fechaHoraLocal);
  if (!partes) {
    throw new RangeError(`Formato de fecha y hora inválido: ${fechaHoraLocal}`);
  }
  const [, a, m, d, h, mi] = partes.map(Number);
  return construirEnCdmx(a, m, d, h, mi, fechaHoraLocal);
}

/** `YYYY-MM-DD` (día de CDMX) → instante UTC de las 00:00 h CDMX de ese día. */
export function diaCdmxAUtc(dia: ClaveDia): Date {
  const partes = PATRON_DIA.exec(dia);
  if (!partes) {
    throw new RangeError(`Formato de día inválido: ${dia}`);
  }
  const [, a, m, d] = partes.map(Number);
  return construirEnCdmx(a, m, d, 0, 0, dia);
}

/** Instante UTC → fecha con los componentes (año, mes, día, hora…) en hora de CDMX. */
export function utcACdmx(fecha: Date): TZDate {
  return new TZDate(fecha.getTime(), ZONA);
}

/** Inicio (00:00:00.000 h CDMX) del día de CDMX al que pertenece el instante. */
export function inicioDiaCdmx(fecha: Date): Date {
  const enCdmx = utcACdmx(fecha);
  return construirEnCdmx(enCdmx.getFullYear(), enCdmx.getMonth() + 1, enCdmx.getDate(), 0, 0, "");
}

/** Fin (23:59:59.999 h CDMX) del día de CDMX al que pertenece el instante. */
export function finDelDiaCdmx(fecha: Date): Date {
  const siguiente = utcACdmx(inicioDiaCdmx(fecha));
  const inicioSiguiente = addDays(siguiente, 1);
  return new Date(inicioSiguiente.getTime() - 1);
}

/** Clave `YYYY-MM-DD` del día de CDMX del instante (para comparar y agrupar por día). */
export function claveDiaCdmx(fecha: Date): ClaveDia {
  return format(utcACdmx(fecha), "yyyy-MM-dd");
}

/** Clave `YYYY-MM` del mes de CDMX del instante (reportes mensuales). */
export function claveMesCdmx(fecha: Date): string {
  return format(utcACdmx(fecha), "yyyy-MM");
}

/** Día de hoy en CDMX. */
export function hoyCdmx(ahora: Date = new Date()): ClaveDia {
  return claveDiaCdmx(ahora);
}

/** Día de mañana en CDMX. */
export function mananaCdmx(ahora: Date = new Date()): ClaveDia {
  return format(addDays(utcACdmx(ahora), 1), "yyyy-MM-dd");
}

/** Suma días naturales a una clave de día. */
export function sumarDias(dia: ClaveDia, dias: number): ClaveDia {
  return claveDiaCdmx(addDays(utcACdmx(diaCdmxAUtc(dia)), dias));
}

/** 23:59:59.999 h CDMX del día (fecha del evento + 10 días naturales) — research R6. */
export function fechaDesactivacionAutomatica(fechaEvento: Date): Date {
  const diaLimite = sumarDias(claveDiaCdmx(fechaEvento), 10);
  return finDelDiaCdmx(diaCdmxAUtc(diaLimite));
}

const MS_POR_DIA = 86_400_000;

function diaAUtcMedianoche(dia: ClaveDia): number {
  const [a, m, d] = dia.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
}

/** Días naturales de CDMX entre hoy y la fecha (0 = hoy, negativo = ya pasó). */
export function diasRestantes(fecha: Date, ahora: Date = new Date()): number {
  return Math.round(
    (diaAUtcMedianoche(claveDiaCdmx(fecha)) - diaAUtcMedianoche(claveDiaCdmx(ahora))) / MS_POR_DIA,
  );
}

/** "domingo 14 de marzo de 2027, 13:00 h" */
export function formatearFechaLarga(fecha: Date): string {
  return format(utcACdmx(fecha), "EEEE d 'de' MMMM 'de' yyyy, HH:mm 'h'", { locale: es });
}

/** "domingo 14 de marzo de 2027" */
export function formatearDia(fecha: Date): string {
  return format(utcACdmx(fecha), "EEEE d 'de' MMMM 'de' yyyy", { locale: es });
}

/** "13:00 h" */
export function formatearHora(fecha: Date): string {
  return format(utcACdmx(fecha), "HH:mm 'h'", { locale: es });
}

/** Valor para `<input type="datetime-local">` en hora de CDMX. */
export function utcAValorDatetimeLocal(fecha: Date): string {
  return format(utcACdmx(fecha), "yyyy-MM-dd'T'HH:mm");
}

/** Valor para `<input type="date">` (día de CDMX). */
export function utcAValorFecha(fecha: Date): ClaveDia {
  return claveDiaCdmx(fecha);
}

/** Instante en UTC con formato compacto de calendarios: "20270314T190000Z" (.ics y Google). */
export function formatoCalendarioUtc(fecha: Date): string {
  return format(new TZDate(fecha.getTime(), "UTC"), "yyyyMMdd'T'HHmmss'Z'");
}

/** "domingo 14 de marzo · 16:00 h" (itinerario). */
export function formatearDiaCortoYHora(fecha: Date): string {
  return format(utcACdmx(fecha), "EEEE d 'de' MMMM · HH:mm 'h'", { locale: es });
}

/** Año en curso en CDMX (texto de derechos del pie). No usa la zona del servidor. */
export function anioCdmx(ahora: Date = new Date()): number {
  return Number(claveDiaCdmx(ahora).slice(0, 4));
}

/** "2026-12" → "diciembre de 2026" (reportes por mes). */
export function formatearMes(claveMes: string): string {
  return format(utcACdmx(diaCdmxAUtc(`${claveMes}-01`)), "MMMM 'de' yyyy", { locale: es });
}

/** Primer día del mes de CDMX que contiene `dia`: "2026-12-18" → "2026-12-01". */
export function inicioDeMes(dia: ClaveDia): ClaveDia {
  return `${dia.slice(0, 7)}-01`;
}
