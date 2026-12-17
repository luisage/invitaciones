import {
  Cormorant_Garamond,
  Dancing_Script,
  Great_Vibes,
  Lora,
  Playfair_Display,
} from "next/font/google";

// Lista predefinida de tipografías de títulos (data-model.md → Invitacion.tipografiaTitulos).
// Las claves son los valores del enum en BD; la primera es el valor por defecto.
// PROVISIONAL: el negocio aún no ha definido las fuentes; cambiar aquí y en el enum de
// prisma/schema.prisma si se eligen otras.
// Ninguna se precarga: cada invitación usa solo una, así no se descargan las cinco.

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--fuente-playfair-display",
  preload: false,
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--fuente-great-vibes",
  preload: false,
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  variable: "--fuente-dancing-script",
  preload: false,
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--fuente-cormorant-garamond",
  preload: false,
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--fuente-lora",
  preload: false,
});

export const TIPOGRAFIAS = {
  PLAYFAIR_DISPLAY: { nombre: "Playfair Display", fuente: playfairDisplay },
  GREAT_VIBES: { nombre: "Great Vibes", fuente: greatVibes },
  DANCING_SCRIPT: { nombre: "Dancing Script", fuente: dancingScript },
  CORMORANT_GARAMOND: { nombre: "Cormorant Garamond", fuente: cormorantGaramond },
  LORA: { nombre: "Lora", fuente: lora },
} as const;

export type TipografiaTitulos = keyof typeof TIPOGRAFIAS;

export const TIPOGRAFIA_POR_DEFECTO: TipografiaTitulos = "PLAYFAIR_DISPLAY";

export const OPCIONES_TIPOGRAFIA = Object.entries(TIPOGRAFIAS).map(([valor, { nombre }]) => ({
  valor: valor as TipografiaTitulos,
  nombre,
}));

/** Clase CSS que aplica la tipografía elegida a los títulos de una invitación. */
export function claseTipografia(tipografia: TipografiaTitulos): string {
  return TIPOGRAFIAS[tipografia].fuente.className;
}
