"use client";

import { createContext, useContext } from "react";
import type { ErroresPorCampo } from "@/lib/resultado";

// Estado compartido entre Formulario, Campo y Boton (errores por campo y envío en curso).

export type ContextoFormulario = { errores: ErroresPorCampo; pendiente: boolean };

export const ContextoFormularioReact = createContext<ContextoFormulario>({ errores: {}, pendiente: false });

export function useContextoFormulario(): ContextoFormulario {
  return useContext(ContextoFormularioReact);
}
