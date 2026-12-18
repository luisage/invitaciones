import { describe, expect, it } from "vitest";
import { MAX_PASES_INVITACION, validarLimitePases } from "@/lib/reglas/pases";

// Límite de 300 pases por invitación (RN-12, research R22, tabla de data-model.md → Invitado).

describe("validarLimitePases", () => {
  it("el máximo es 300", () => {
    expect(MAX_PASES_INVITACION).toBe(300);
  });

  describe("crear invitado", () => {
    it("acepta mientras la suma no pase de 300", () => {
      expect(validarLimitePases({ actual: 0, nuevos: 4 })).toEqual({ ok: true });
      expect(validarLimitePases({ actual: 296, nuevos: 4 })).toEqual({ ok: true });
    });

    it("296 + 6 → rechazado, quedan 4 disponibles (HU-21, escenario 3)", () => {
      expect(validarLimitePases({ actual: 296, nuevos: 6 })).toEqual({ ok: false, disponibles: 4 });
    });

    it("con exactamente 300, otro invitado → quedan 0 disponibles", () => {
      expect(validarLimitePases({ actual: 300, nuevos: 1 })).toEqual({ ok: false, disponibles: 0 });
    });
  });

  describe("editar invitado", () => {
    it("descuenta los pases anteriores del invitado editado", () => {
      // 296 en total; el invitado tenía 2 y pasa a 6 → 294 + 6 = 300.
      expect(validarLimitePases({ actual: 296, anteriores: 2, nuevos: 6 })).toEqual({ ok: true });
    });

    it("si pasa de 300, los disponibles incluyen los pases que ya tenía", () => {
      // 296 − 2 = 294 → disponibles 6 para ese invitado.
      expect(validarLimitePases({ actual: 296, anteriores: 2, nuevos: 7 })).toEqual({ ok: false, disponibles: 6 });
    });

    it("bajar pases siempre cabe", () => {
      expect(validarLimitePases({ actual: 300, anteriores: 10, nuevos: 5 })).toEqual({ ok: true });
    });
  });

  describe("importar Excel", () => {
    it("acepta si Σ actual + Σ filas válidas ≤ 300", () => {
      expect(validarLimitePases({ actual: 280, nuevos: 20, operacion: "importacion" })).toEqual({ ok: true });
    });

    it("280 + 30 → no se importa nada y sobran 10", () => {
      expect(validarLimitePases({ actual: 280, nuevos: 30, operacion: "importacion" })).toEqual({
        ok: false,
        sobran: 10,
      });
    });
  });

  it("los disponibles nunca son negativos", () => {
    expect(validarLimitePases({ actual: 305, nuevos: 1 })).toEqual({ ok: false, disponibles: 0 });
  });
});
