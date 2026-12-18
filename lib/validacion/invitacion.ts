import { z } from "zod";
import { cdmxLocalAUtc } from "@/lib/fechas";
import { validarFechasInvitacion } from "@/lib/reglas/fechas-invitacion";
import { PATRON_SLUG } from "@/lib/slug";
import { casilla, dia, fechaHora, id, texto, textoOpcional } from "@/lib/validacion/comunes";
import {
  TipoEvento,
  TipoPortada,
  TipografiaTitulos,
  VisibilidadComentarios,
} from "@/lib/generated/prisma/enums";

// Esquema de guardarInvitacion (HU-11). Se ejecuta en el navegador (Formulario) y en el servidor.
// data-model.md → Invitacion.festejados, Invitacion.frase, Invitacion.slug,
// Invitacion.colorPrincipal, Invitacion.colorSecundario, Invitacion.tipoEvento,
// Invitacion.tipoPortada, Invitacion.eventoLugar, Invitacion.eventoDireccion,
// Invitacion.eventoMapsUrl, Invitacion.ceremoniaLugar, Invitacion.ceremoniaDireccion,
// Invitacion.ceremoniaMapsUrl, Invitacion.codigoVestimenta, Invitacion.datosTransferencia,
// Invitacion.visibilidadComentarios, MomentoItinerario.nombre, RegaloLink.tienda,
// RegaloLink.url, Venta.fechaVenta.

function enumDe<T extends Record<string, string>>(objeto: T, mensaje: string) {
  return z.enum(Object.values(objeto) as [T[keyof T], ...T[keyof T][]], { error: mensaje });
}

const color = z
  .string({ error: "Elige un color." })
  .regex(/^#[0-9a-fA-F]{6}$/, { error: "Elige un color válido." })
  .transform((valor) => valor.toLowerCase());

/** URL https opcional (Google Maps, tiendas). */
const urlHttps = (mensaje: string) =>
  z
    .string()
    .trim()
    .max(2000, { error: "El link es demasiado largo." })
    .nullish()
    .transform((valor) => (valor ? valor : null))
    .refine((valor) => valor === null || /^https:\/\/[^\s]+\.[^\s]+/.test(valor), { error: mensaje });

/** Arreglo que el formulario envía como JSON en un campo oculto. */
function listaJson<T extends z.ZodType>(elemento: T, maximo: number, nombreLista: string) {
  return z.preprocess(
    (valor) => {
      if (typeof valor !== "string") return valor ?? [];
      try {
        return JSON.parse(valor || "[]");
      } catch {
        return null;
      }
    },
    z.array(elemento, { error: `La lista de ${nombreLista} no es válida.` }).max(maximo, {
      error: `Máximo ${maximo} elementos en ${nombreLista}.`,
    }),
  );
}

const momentoItinerario = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: "Escribe el nombre de cada momento del itinerario." })
    .max(80, { error: "El nombre de cada momento debe tener máximo 80 caracteres." }),
  fechaHora: z
    .string()
    .min(1, { error: "Escribe la fecha y hora de cada momento del itinerario." })
    .pipe(fechaHora),
});

const regalo = z.object({
  tienda: z
    .string()
    .trim()
    .min(1, { error: "Escribe el nombre de cada tienda de la mesa de regalos." })
    .max(60, { error: "El nombre de cada tienda debe tener máximo 60 caracteres." }),
  url: z
    .string()
    .trim()
    .max(2000)
    .regex(/^https:\/\/[^\s]+\.[^\s]+/, { error: "Cada link de la mesa de regalos debe empezar con https://" }),
});

const MAPS = "El link de Google Maps debe empezar con https://";

const base = z.object({
  invitacionId: id.nullish(),
  clienteId: id.refine(Boolean, { error: "Elige el cliente." }),
  tipoEvento: enumDe(TipoEvento, "Elige el tipo de evento."),
  festejados: texto(1, 120),
  frase: textoOpcional(300),
  fechaEvento: fechaHora,
  fechaLimiteConfirmacion: dia,
  fechaVenta: dia,
  slug: z
    .string({ error: "Este campo es obligatorio." })
    .trim()
    .min(3, { error: "El slug debe tener al menos 3 caracteres." })
    .max(60, { error: "Máximo 60 caracteres." })
    .regex(PATRON_SLUG, { error: "Usa solo minúsculas sin acentos, números y guiones (ej. ana-y-luis)." }),

  colorPrincipal: color,
  colorSecundario: color,
  tipografiaTitulos: enumDe(TipografiaTitulos, "Elige una tipografía."),
  tipoPortada: enumDe(TipoPortada, "Elige el fondo de portada."),

  secCuentaRegresiva: casilla,
  secEvento: casilla,
  secCeremonia: casilla,
  secItinerario: casilla,
  secGaleria: casilla,
  secRegalos: casilla,
  secVestimenta: casilla,
  secConfirmacion: casilla,
  secComentarios: casilla,

  eventoLugar: textoOpcional(200),
  eventoDireccion: textoOpcional(300),
  eventoMapsUrl: urlHttps(MAPS),
  ceremoniaLugar: textoOpcional(200),
  ceremoniaDireccion: textoOpcional(300),
  ceremoniaMapsUrl: urlHttps(MAPS),
  ceremoniaFechaHora: z
    .string()
    .nullish()
    .transform((valor) => (valor ? valor : null))
    .refine(
      (valor) => {
        if (valor === null) return true;
        try {
          cdmxLocalAUtc(valor);
          return true;
        } catch {
          return false;
        }
      },
      { error: "Escribe una fecha y hora válidas." },
    ),
  codigoVestimenta: textoOpcional(300),
  datosTransferencia: textoOpcional(1000),
  visibilidadComentarios: enumDe(VisibilidadComentarios, "Elige la visibilidad de los comentarios."),

  itinerario: listaJson(momentoItinerario, 30, "el itinerario"),
  regalos: listaJson(regalo, 20, "la mesa de regalos"),

  // Fechas guardadas (solo en edición). Permiten aplicar en el navegador la regla "no en el
  // pasado solo si cambian las fechas"; el servidor usa las de la BD, nunca estas.
  fechaEventoOriginal: z.string().nullish(),
  fechaLimiteOriginal: z.string().nullish(),
});

export type DatosInvitacion = z.output<typeof base>;

const OBLIGATORIO_FIESTA = "Obligatorio si la sección Fiesta está activa.";
const OBLIGATORIO_CEREMONIA = "Obligatorio si la sección Ceremonia está activa.";

/** Datos de las fechas en el formato de la regla pura. */
export function fechasDe(datos: DatosInvitacion) {
  return {
    fechaEvento: cdmxLocalAUtc(datos.fechaEvento),
    fechaLimiteConfirmacion: datos.fechaLimiteConfirmacion,
    ceremoniaFechaHora: datos.secCeremonia && datos.ceremoniaFechaHora ? cdmxLocalAUtc(datos.ceremoniaFechaHora) : null,
    itinerario: datos.secItinerario
      ? datos.itinerario.map((momento) => ({ nombre: momento.nombre, fechaHora: cdmxLocalAUtc(momento.fechaHora) }))
      : [],
  };
}

export const esquemaInvitacion = base.superRefine((datos, contexto) => {
  const requerir = (campo: keyof DatosInvitacion, mensaje: string) => {
    if (!datos[campo]) contexto.addIssue({ code: "custom", path: [campo], message: mensaje });
  };

  if (datos.secEvento) {
    requerir("eventoLugar", OBLIGATORIO_FIESTA);
    requerir("eventoDireccion", OBLIGATORIO_FIESTA);
    requerir("eventoMapsUrl", OBLIGATORIO_FIESTA);
  }
  if (datos.secCeremonia) {
    requerir("ceremoniaLugar", OBLIGATORIO_CEREMONIA);
    requerir("ceremoniaDireccion", OBLIGATORIO_CEREMONIA);
    requerir("ceremoniaMapsUrl", OBLIGATORIO_CEREMONIA);
    requerir("ceremoniaFechaHora", OBLIGATORIO_CEREMONIA);
  }
  if (datos.secItinerario && datos.itinerario.length === 0) {
    contexto.addIssue({ code: "custom", path: ["itinerario"], message: "Agrega al menos un momento al itinerario." });
  }
  if (datos.secVestimenta) {
    requerir("codigoVestimenta", "Escribe el código de vestimenta o desactiva la sección.");
  }
  if (datos.secRegalos && datos.regalos.length === 0 && !datos.datosTransferencia) {
    contexto.addIssue({
      code: "custom",
      path: ["regalos"],
      message: "Agrega al menos una tienda o los datos de transferencia.",
    });
  }

  // Reglas de fechas (RN-04, RN-15) con lo guardado según el formulario; el servidor repite esta
  // validación con lo guardado en la BD.
  const guardado =
    datos.fechaEventoOriginal && datos.fechaLimiteOriginal
      ? { fechaEvento: cdmxLocalAUtc(datos.fechaEventoOriginal), fechaLimiteConfirmacion: datos.fechaLimiteOriginal }
      : null;
  const errores = validarFechasInvitacion(fechasDe(datos), guardado);
  for (const [campo, mensajes] of Object.entries(errores)) {
    for (const mensaje of mensajes) contexto.addIssue({ code: "custom", path: [campo], message: mensaje });
  }
});
