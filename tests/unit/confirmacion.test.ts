import { describe, expect, it } from "vitest";
import { cdmxLocalAUtc, diaCdmxAUtc } from "@/lib/fechas";
import { cierreConfirmaciones, puedeConfirmar, validarPasesConfirmados } from "@/lib/reglas/confirmacion";

// Reglas de confirmación (HU-32, RN-05, RN-06). Las pruebas corren con TZ=Europe/Madrid: el corte
// debe ser a medianoche de CDMX, no del sistema.

const invitacion = {
  activa: true,
  secConfirmacion: true,
  fechaLimiteConfirmacion: diaCdmxAUtc("2027-03-01"),
};

describe("puedeConfirmar (RN-06)", () => {
  it("abierta a las 23:59 h CDMX del día límite", () => {
    expect(puedeConfirmar(invitacion, cdmxLocalAUtc("2027-03-01T23:59"))).toEqual({ ok: true });
    expect(puedeConfirmar(invitacion, new Date(cdmxLocalAUtc("2027-03-02T00:00").getTime() - 1))).toEqual({ ok: true });
  });

  it("cerrada a las 00:00 h CDMX del día siguiente", () => {
    expect(puedeConfirmar(invitacion, cdmxLocalAUtc("2027-03-02T00:00"))).toEqual({ ok: false, motivo: "CERRADA" });
  });

  it("el cierre es el último milisegundo del día límite en CDMX", () => {
    expect(cierreConfirmaciones(invitacion.fechaLimiteConfirmacion).toISOString()).toBe("2027-03-02T05:59:59.999Z");
  });

  it("requiere invitación activa", () => {
    expect(puedeConfirmar({ ...invitacion, activa: false }, cdmxLocalAUtc("2027-02-01T12:00"))).toEqual({
      ok: false,
      motivo: "INACTIVA",
    });
  });

  it("requiere la sección de confirmación activa", () => {
    expect(puedeConfirmar({ ...invitacion, secConfirmacion: false }, cdmxLocalAUtc("2027-02-01T12:00"))).toEqual({
      ok: false,
      motivo: "SIN_SECCION",
    });
  });
});

describe("validarPasesConfirmados (RN-05)", () => {
  it("si asiste: de 1 al máximo asignado", () => {
    expect(validarPasesConfirmados({ asiste: true, pases: 1 }, 4)).toEqual({ ok: true, pasesConfirmados: 1 });
    expect(validarPasesConfirmados({ asiste: true, pases: 4 }, 4)).toEqual({ ok: true, pasesConfirmados: 4 });
  });

  it("no acepta más pases que los asignados (4 asignados → 5 no)", () => {
    expect(validarPasesConfirmados({ asiste: true, pases: 5 }, 4)).toEqual({
      ok: false,
      error: "Tienes 4 pases reservados; elige de 1 a 4.",
    });
  });

  it("no acepta 0 ni pases faltantes si asiste", () => {
    expect(validarPasesConfirmados({ asiste: true, pases: 0 }, 4).ok).toBe(false);
    expect(validarPasesConfirmados({ asiste: true, pases: null }, 4).ok).toBe(false);
  });

  it("si no asiste: 0 pases, sin importar lo enviado", () => {
    expect(validarPasesConfirmados({ asiste: false, pases: 3 }, 4)).toEqual({ ok: true, pasesConfirmados: 0 });
  });
});
