// Resultado tipado de toda Server Action (contracts/acciones.md). Los errores de validación se
// devuelven, nunca se lanzan al usuario. Mensajes en español de México.

export type ErroresPorCampo = Record<string, string[]>;

export type Resultado<T = void> =
  | { ok: true; datos: T }
  | { ok: false; error: string; errores?: ErroresPorCampo; datos?: unknown };

export function exito(): Resultado<void>;
export function exito<T>(datos: T): Resultado<T>;
export function exito<T>(datos?: T): Resultado<T | undefined> {
  return { ok: true, datos };
}

export function fallo(error: string, errores?: ErroresPorCampo, datos?: unknown): Resultado<never> {
  return { ok: false, error, ...(errores ? { errores } : {}), ...(datos !== undefined ? { datos } : {}) };
}

export const MENSAJE_REVISA_CAMPOS = "Revisa los campos marcados.";
