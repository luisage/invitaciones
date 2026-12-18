import { claveDiaCdmx, claveMesCdmx, diaCdmxAUtc, sumarDias, type ClaveDia } from "@/lib/fechas";

// Reglas puras de los reportes (HU-14, research R17): rango de días de CDMX y agrupación por día
// o mes de CDMX con el módulo central de fechas (nunca por la zona del servidor).

export type Agrupacion = "dia" | "mes";

/** Días `desde`–`hasta` (inclusive) de CDMX → instantes UTC [inicio, fin). */
export function rangoUtc(desde: ClaveDia, hasta: ClaveDia): { inicio: Date; fin: Date } {
  return { inicio: diaCdmxAUtc(desde), fin: diaCdmxAUtc(sumarDias(hasta, 1)) };
}

export type FilaPeriodo = { clave: string; cantidad: number; montoCentavos: number };

/** Suma por día o mes de CDMX, ordenado del periodo más antiguo al más reciente. */
export function agruparPorPeriodo(
  movimientos: { fecha: Date; montoCentavos: number }[],
  agrupacion: Agrupacion,
): FilaPeriodo[] {
  const clave = agrupacion === "dia" ? claveDiaCdmx : claveMesCdmx;
  const grupos = new Map<string, FilaPeriodo>();
  for (const movimiento of movimientos) {
    const k = clave(movimiento.fecha);
    const fila = grupos.get(k) ?? { clave: k, cantidad: 0, montoCentavos: 0 };
    fila.cantidad += 1;
    fila.montoCentavos += movimiento.montoCentavos;
    grupos.set(k, fila);
  }
  return [...grupos.values()].sort((a, b) => a.clave.localeCompare(b.clave));
}

export function totales(filas: FilaPeriodo[]): { cantidad: number; montoCentavos: number } {
  return filas.reduce((t, f) => ({ cantidad: t.cantidad + f.cantidad, montoCentavos: t.montoCentavos + f.montoCentavos }), {
    cantidad: 0,
    montoCentavos: 0,
  });
}
