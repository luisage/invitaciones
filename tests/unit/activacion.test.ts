import { describe, expect, it } from "vitest";
import { cdmxLocalAUtc, fechaDesactivacionAutomatica } from "@/lib/fechas";
import { estaActiva, modoAlActivar, modoAlDesactivar } from "@/lib/reglas/activacion";

// data-model.md → Invitacion.modoActivacion, Invitacion.desactivacionAutomaticaEn (research R6).

const desactivacionAutomaticaEn = fechaDesactivacionAutomatica(cdmxLocalAUtc("2026-12-24T20:00"));
const antes = cdmxLocalAUtc("2027-01-03T23:59");
const despues = cdmxLocalAUtc("2027-01-04T00:00");

describe("estaActiva", () => {
  it("AUTOMATICO: activa hasta las 23:59:59 h CDMX del día evento + 10", () => {
    expect(estaActiva({ modoActivacion: "AUTOMATICO", desactivacionAutomaticaEn }, antes)).toBe(true);
    expect(estaActiva({ modoActivacion: "AUTOMATICO", desactivacionAutomaticaEn }, despues)).toBe(false);
  });

  it("ACTIVA_MANUAL sigue activa aunque haya vencido", () => {
    expect(estaActiva({ modoActivacion: "ACTIVA_MANUAL", desactivacionAutomaticaEn }, despues)).toBe(true);
  });

  it("INACTIVA_MANUAL está inactiva aunque no haya vencido", () => {
    expect(estaActiva({ modoActivacion: "INACTIVA_MANUAL", desactivacionAutomaticaEn }, antes)).toBe(false);
  });
});

describe("transiciones", () => {
  it("activar: AUTOMATICO si no ha vencido, ACTIVA_MANUAL si ya venció", () => {
    expect(modoAlActivar({ desactivacionAutomaticaEn }, antes)).toBe("AUTOMATICO");
    expect(modoAlActivar({ desactivacionAutomaticaEn }, despues)).toBe("ACTIVA_MANUAL");
  });

  it("desactivar siempre deja INACTIVA_MANUAL", () => {
    expect(modoAlDesactivar()).toBe("INACTIVA_MANUAL");
  });

  it("reactivada tras vencer, se mantiene activa hasta que el admin la desactive", () => {
    const modo = modoAlActivar({ desactivacionAutomaticaEn }, despues);
    const mesDespues = cdmxLocalAUtc("2027-02-04T12:00");
    expect(estaActiva({ modoActivacion: modo, desactivacionAutomaticaEn }, mesDespues)).toBe(true);
  });
});
