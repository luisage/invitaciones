import { MAX_PASES_INVITACION } from "@/lib/reglas/pases";

// Límites y mensajes de la importación compartidos con el navegador (sin exceljs), para revisar el
// archivo antes de enviarlo (contracts/excel.md).

export const LIMITE_BYTES_IMPORTACION = 2 * 1024 * 1024;

export function mensajeSobran(sobran: number): string {
  return `La importación supera el límite de ${MAX_PASES_INVITACION} pases por ${sobran} ${sobran === 1 ? "pase" : "pases"}.`;
}
