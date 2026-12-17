"use client";

import type { ButtonHTMLAttributes } from "react";
import { useContextoFormulario } from "@/components/ui/contexto-formulario";

type Variante = "primario" | "secundario" | "peligro" | "texto";

const ESTILOS: Record<Variante, string> = {
  primario: "bg-neutral-900 text-white hover:bg-neutral-700 disabled:bg-neutral-400",
  secundario: "border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-100 disabled:text-neutral-400",
  peligro: "bg-red-700 text-white hover:bg-red-800 disabled:bg-red-300",
  texto: "text-neutral-900 underline-offset-4 hover:underline disabled:text-neutral-400",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  /** Texto mientras se envía (solo botones de envío dentro de un Formulario). */
  textoPendiente?: string;
  anchoCompleto?: boolean;
};

/** Botón con área táctil mínima de 44 px (principio IV). */
export function Boton({
  variante = "primario",
  textoPendiente,
  anchoCompleto = false,
  type = "button",
  disabled,
  className = "",
  children,
  ...resto
}: Props) {
  const { pendiente } = useContextoFormulario();
  const enviando = type === "submit" && pendiente;
  return (
    <button
      type={type}
      disabled={disabled || enviando}
      aria-busy={enviando || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 disabled:cursor-not-allowed ${ESTILOS[variante]} ${anchoCompleto ? "w-full" : ""} ${className}`}
      {...resto}
    >
      {enviando && textoPendiente ? textoPendiente : children}
    </button>
  );
}
