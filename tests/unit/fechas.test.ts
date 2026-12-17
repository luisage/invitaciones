import { describe, expect, it } from "vitest";
import {
  cdmxLocalAUtc,
  claveDiaCdmx,
  claveMesCdmx,
  diaCdmxAUtc,
  diasRestantes,
  fechaDesactivacionAutomatica,
  finDelDiaCdmx,
  formatearDia,
  formatearFechaLarga,
  formatearHora,
  hoyCdmx,
  inicioDiaCdmx,
  mananaCdmx,
  utcACdmx,
  utcAValorDatetimeLocal,
  utcAValorFecha,
} from "@/lib/fechas";

// vitest.config.ts fija TZ=Europe/Madrid: si algo dependiera de la zona del proceso, estas
// pruebas fallarían (principio II).

describe("zona del proceso", () => {
  it("las pruebas corren fuera de CDMX", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("Europe/Madrid");
  });
});

describe("cdmxLocalAUtc", () => {
  it("interpreta la fecha y hora capturada como hora de CDMX", () => {
    expect(cdmxLocalAUtc("2027-03-14T13:00").toISOString()).toBe("2027-03-14T19:00:00.000Z");
  });

  it("cruza al día siguiente en UTC por la noche", () => {
    expect(cdmxLocalAUtc("2026-12-31T23:30").toISOString()).toBe("2027-01-01T05:30:00.000Z");
  });

  it("rechaza formatos y fechas inválidas", () => {
    expect(() => cdmxLocalAUtc("2027-02-30T10:00")).toThrow();
    expect(() => cdmxLocalAUtc("2027-03-14 13:00")).toThrow();
    expect(() => cdmxLocalAUtc("2027-03-14T24:00")).toThrow();
  });
});

describe("utcACdmx", () => {
  it("devuelve los componentes en hora de CDMX", () => {
    const d = utcACdmx(new Date("2027-03-14T19:00:00Z"));
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2027, 3, 14, 13, 0,
    ]);
  });
});

describe("formatos en español de México", () => {
  const evento = new Date("2027-03-14T19:00:00Z");

  it("formatearFechaLarga", () => {
    expect(formatearFechaLarga(evento)).toBe("domingo 14 de marzo de 2027, 13:00 h");
  });

  it("formatearDia y formatearHora", () => {
    expect(formatearDia(evento)).toBe("domingo 14 de marzo de 2027");
    expect(formatearHora(evento)).toBe("13:00 h");
  });

  it("valores para inputs de formulario", () => {
    expect(utcAValorDatetimeLocal(evento)).toBe("2027-03-14T13:00");
    expect(utcAValorFecha(new Date("2027-03-15T05:30:00Z"))).toBe("2027-03-14");
  });
});

describe("días de CDMX", () => {
  it("diaCdmxAUtc guarda el día como 00:00 h CDMX", () => {
    expect(diaCdmxAUtc("2027-03-01").toISOString()).toBe("2027-03-01T06:00:00.000Z");
    expect(() => diaCdmxAUtc("2027-13-01")).toThrow();
  });

  it("inicioDiaCdmx y finDelDiaCdmx", () => {
    const tarde = new Date("2027-03-15T04:00:00Z"); // 14/mar 22:00 h CDMX
    expect(inicioDiaCdmx(tarde).toISOString()).toBe("2027-03-14T06:00:00.000Z");
    expect(finDelDiaCdmx(tarde).toISOString()).toBe("2027-03-15T05:59:59.999Z");
  });

  it("hoyCdmx y mananaCdmx usan el día de CDMX, no el de UTC", () => {
    const ahora = new Date("2026-12-17T03:00:00Z"); // 16/dic 21:00 h CDMX
    expect(hoyCdmx(ahora)).toBe("2026-12-16");
    expect(mananaCdmx(ahora)).toBe("2026-12-17");
    expect(mananaCdmx(new Date("2026-12-31T18:00:00Z"))).toBe("2027-01-01");
  });

  it("un pago a las 23:30 h CDMX cuenta en ese día y mes", () => {
    const pago = cdmxLocalAUtc("2027-01-31T23:30");
    expect(pago.toISOString()).toBe("2027-02-01T05:30:00.000Z");
    expect(claveDiaCdmx(pago)).toBe("2027-01-31");
    expect(claveMesCdmx(pago)).toBe("2027-01");
  });
});

describe("fechaDesactivacionAutomatica", () => {
  it("evento el 24/dic/2026 → 3/ene/2027 a las 23:59:59 h CDMX", () => {
    const evento = cdmxLocalAUtc("2026-12-24T20:00");
    const fin = fechaDesactivacionAutomatica(evento);
    expect(fin.toISOString()).toBe("2027-01-04T05:59:59.999Z");
    expect(claveDiaCdmx(fin)).toBe("2027-01-03");
  });

  it("usa el día de CDMX aunque en UTC ya sea el día siguiente", () => {
    const evento = cdmxLocalAUtc("2027-03-14T22:00"); // 15/mar 04:00 Z
    expect(claveDiaCdmx(fechaDesactivacionAutomatica(evento))).toBe("2027-03-24");
  });
});

describe("diasRestantes", () => {
  const evento = cdmxLocalAUtc("2027-03-14T13:00");

  it("cuenta días naturales de CDMX", () => {
    expect(diasRestantes(evento, cdmxLocalAUtc("2027-03-13T23:59"))).toBe(1);
    expect(diasRestantes(evento, cdmxLocalAUtc("2027-03-14T08:00"))).toBe(0);
    expect(diasRestantes(evento, cdmxLocalAUtc("2027-03-01T00:00"))).toBe(13);
  });

  it("es negativo si la fecha ya pasó", () => {
    expect(diasRestantes(evento, cdmxLocalAUtc("2027-03-16T10:00"))).toBe(-2);
  });
});
