import { randomBytes } from "node:crypto";

// Tokens de links personalizados: 16 caracteres base62 (≈95 bits), no secuenciales (RN-10, R7).

const ALFABETO = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const LONGITUD_TOKEN = 16;
export const PATRON_TOKEN = /^[0-9A-Za-z]{16}$/;

// 248 es el mayor múltiplo de 62 menor que 256: los bytes ≥ 248 se descartan para no sesgar.
const LIMITE_SIN_SESGO = 248;

export function generarToken(longitud: number = LONGITUD_TOKEN): string {
  let token = "";
  while (token.length < longitud) {
    for (const byte of randomBytes(longitud * 2)) {
      if (byte < LIMITE_SIN_SESGO) {
        token += ALFABETO[byte % 62];
        if (token.length === longitud) break;
      }
    }
  }
  return token;
}
