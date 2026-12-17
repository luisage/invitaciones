// Montos en centavos (Int) para evitar errores de punto flotante (research R16). Moneda MXN.

const formatoMxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

/** 123400 → "$1,234.00" */
export function formatearMxn(centavos: number): string {
  return formatoMxn.format(centavos / 100);
}

const PATRON_PESOS = /^\d+(\.\d{1,2})?$/;

/** "1,234.5" | 1234.5 → 123450. Acepta "$" y separadores de miles; máximo 2 decimales. */
export function pesosACentavos(pesos: string | number): number {
  const texto = (typeof pesos === "number" ? pesos.toFixed(2) : pesos).replace(/[$,\s]/g, "");
  if (!PATRON_PESOS.test(texto)) {
    throw new RangeError(`Monto inválido: ${pesos}`);
  }
  const [enteros, decimales = ""] = texto.split(".");
  return Number(enteros) * 100 + Number(decimales.padEnd(2, "0"));
}

/** 123456 → "1234.56" (valor para un input de monto). */
export function centavosAPesos(centavos: number): string {
  return (centavos / 100).toFixed(2);
}
