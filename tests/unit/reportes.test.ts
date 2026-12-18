import { describe, expect, it } from "vitest";
import { anioCdmx, cdmxLocalAUtc, diaCdmxAUtc, formatearMes, inicioDeMes } from "@/lib/fechas";
import { agruparPorPeriodo, rangoUtc, totales } from "@/lib/reglas/reportes";

// Reportes por día/mes de CDMX (HU-14, research R17). Corre con TZ=Europe/Madrid: la agrupación
// no puede depender de la zona del servidor.

describe("agruparPorPeriodo", () => {
  it("un pago a las 23:30 h CDMX cuenta en ese día y no en el siguiente (HU-14, escenario 1)", () => {
    const pagos = [
      { fecha: cdmxLocalAUtc("2027-03-14T23:30"), montoCentavos: 50_000 },
      { fecha: cdmxLocalAUtc("2027-03-15T00:10"), montoCentavos: 20_000 },
    ];
    expect(agruparPorPeriodo(pagos, "dia")).toEqual([
      { clave: "2027-03-14", cantidad: 1, montoCentavos: 50_000 },
      { clave: "2027-03-15", cantidad: 1, montoCentavos: 20_000 },
    ]);
  });

  it("ventas por fecha de venta (00:00 h CDMX) se agrupan en su día y su mes", () => {
    const ventas = [
      { fecha: diaCdmxAUtc("2027-02-28"), montoCentavos: 150_000 },
      { fecha: diaCdmxAUtc("2027-03-01"), montoCentavos: 120_000 },
      { fecha: diaCdmxAUtc("2027-03-31"), montoCentavos: 100_000 },
    ];
    expect(agruparPorPeriodo(ventas, "mes")).toEqual([
      { clave: "2027-02", cantidad: 1, montoCentavos: 150_000 },
      { clave: "2027-03", cantidad: 2, montoCentavos: 220_000 },
    ]);
    expect(totales(agruparPorPeriodo(ventas, "mes"))).toEqual({ cantidad: 3, montoCentavos: 370_000 });
  });

  it("el último día del mes a las 23:30 h CDMX sigue siendo de ese mes", () => {
    expect(agruparPorPeriodo([{ fecha: cdmxLocalAUtc("2027-01-31T23:30"), montoCentavos: 1 }], "mes")[0].clave).toBe("2027-01");
  });
});

describe("rangoUtc (HU-14, escenario 2)", () => {
  it("de 00:00 h CDMX del primer día a 00:00 h CDMX del día siguiente al último", () => {
    const { inicio, fin } = rangoUtc("2027-03-01", "2027-03-14");
    expect(inicio.toISOString()).toBe("2027-03-01T06:00:00.000Z");
    expect(fin.toISOString()).toBe("2027-03-15T06:00:00.000Z");
    const dentro = cdmxLocalAUtc("2027-03-14T23:30");
    const fuera = cdmxLocalAUtc("2027-03-15T00:00");
    expect(dentro >= inicio && dentro < fin).toBe(true);
    expect(fuera >= inicio && fuera < fin).toBe(false);
  });
});

describe("etiquetas de mes", () => {
  it("formatea el mes y calcula su primer día", () => {
    expect(formatearMes("2026-12")).toBe("diciembre de 2026");
    expect(inicioDeMes("2026-12-18")).toBe("2026-12-01");
  });
});

describe("anioCdmx", () => {
  it("el 31 de diciembre a las 20:00 h CDMX sigue siendo ese año, aunque en UTC ya sea el siguiente", () => {
    expect(anioCdmx(cdmxLocalAUtc("2026-12-31T20:00"))).toBe(2026);
    expect(anioCdmx(cdmxLocalAUtc("2027-01-01T00:00"))).toBe(2027);
  });
});
