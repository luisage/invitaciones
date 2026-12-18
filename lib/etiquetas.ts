import type { TipoEvento } from "@/lib/generated/prisma/enums";

// Textos en español de México para los valores de los enums.

export const ETIQUETA_TIPO_EVENTO: Record<TipoEvento, string> = {
  BODA: "Boda",
  XV_ANOS: "XV años",
  CUMPLEANOS: "Cumpleaños",
  BAUTIZO: "Bautizo",
  PRIMERA_COMUNION: "Primera comunión",
  BABY_SHOWER: "Baby shower",
  OTRO: "Otro",
};

/** Título del evento para el calendario: "Boda de Ana & Luis", "XV años de Sofía". */
export function tituloEvento(tipo: TipoEvento, festejados: string): string {
  return tipo === "OTRO" ? festejados : `${ETIQUETA_TIPO_EVENTO[tipo]} de ${festejados}`;
}
