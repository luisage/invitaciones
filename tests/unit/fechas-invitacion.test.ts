import { describe, expect, it } from "vitest";
import { cdmxLocalAUtc } from "@/lib/fechas";
import { ordenarItinerario, validarFechasInvitacion, type FechasInvitacion } from "@/lib/reglas/fechas-invitacion";

// HU-11, RN-04, RN-15 (research R24). "Hoy" se inyecta: las pruebas no dependen del reloj.

const hoy16dic = cdmxLocalAUtc("2026-12-16T10:00");

function fechas(cambios: Partial<FechasInvitacion> = {}): FechasInvitacion {
  return {
    fechaEvento: cdmxLocalAUtc("2026-12-24T13:00"),
    fechaLimiteConfirmacion: "2026-12-20",
    ceremoniaFechaHora: null,
    itinerario: [],
    ...cambios,
  };
}

describe("fecha límite < día del evento (siempre)", () => {
  it("evento 24/dic: límite 23/dic se acepta", () => {
    expect(validarFechasInvitacion(fechas({ fechaLimiteConfirmacion: "2026-12-23" }), null, hoy16dic)).toEqual({});
  });

  it("límite 24/dic o 25/dic se rechaza, indicando el máximo (23/dic)", () => {
    for (const limite of ["2026-12-24", "2026-12-25"]) {
      const errores = validarFechasInvitacion(fechas({ fechaLimiteConfirmacion: limite }), null, hoy16dic);
      expect(errores.fechaLimiteConfirmacion?.[0]).toBe(
        "La fecha límite debe ser anterior al día del evento (como máximo el miércoles 23 de diciembre de 2026).",
      );
    }
  });

  it("se valida también al editar sin cambiar fechas", () => {
    const guardado = { fechaEvento: cdmxLocalAUtc("2026-12-24T13:00"), fechaLimiteConfirmacion: "2026-12-24" };
    const errores = validarFechasInvitacion(fechas({ fechaLimiteConfirmacion: "2026-12-24" }), guardado, hoy16dic);
    expect(errores.fechaLimiteConfirmacion).toBeDefined();
  });

  it("compara el día de CDMX, no el de UTC (evento a las 22:00 h CDMX)", () => {
    const evento = cdmxLocalAUtc("2026-12-24T22:00"); // 25/dic 04:00 Z
    expect(
      validarFechasInvitacion(fechas({ fechaEvento: evento, fechaLimiteConfirmacion: "2026-12-24" }), null, hoy16dic)
        .fechaLimiteConfirmacion,
    ).toBeDefined();
  });
});

describe("no en el pasado: solo al crear o si cambian las fechas", () => {
  it("al crear, límite de ayer (15/dic) se rechaza", () => {
    const errores = validarFechasInvitacion(fechas({ fechaLimiteConfirmacion: "2026-12-15" }), null, hoy16dic);
    expect(errores.fechaLimiteConfirmacion).toEqual(["La fecha límite no puede estar en el pasado."]);
  });

  it("al crear, evento hoy (16/dic) se rechaza; mañana (17/dic) con límite hoy se acepta", () => {
    const hoyEvento = fechas({ fechaEvento: cdmxLocalAUtc("2026-12-16T20:00"), fechaLimiteConfirmacion: "2026-12-15" });
    expect(validarFechasInvitacion(hoyEvento, null, hoy16dic).fechaEvento).toEqual(["El evento debe ser a partir de mañana."]);

    const manana = fechas({ fechaEvento: cdmxLocalAUtc("2026-12-17T13:00"), fechaLimiteConfirmacion: "2026-12-16" });
    expect(validarFechasInvitacion(manana, null, hoy16dic)).toEqual({});
  });

  it("el 22/dic, editar la frase con límite 20/dic (ya pasado) se acepta", () => {
    const hoy22 = cdmxLocalAUtc("2026-12-22T09:00");
    const guardado = { fechaEvento: cdmxLocalAUtc("2026-12-24T13:00"), fechaLimiteConfirmacion: "2026-12-20" };
    expect(validarFechasInvitacion(fechas(), guardado, hoy22)).toEqual({});
  });

  it("el 22/dic, cambiar la fecha límite a una pasada se rechaza", () => {
    const hoy22 = cdmxLocalAUtc("2026-12-22T09:00");
    const guardado = { fechaEvento: cdmxLocalAUtc("2026-12-24T13:00"), fechaLimiteConfirmacion: "2026-12-20" };
    const errores = validarFechasInvitacion(fechas({ fechaLimiteConfirmacion: "2026-12-21" }), guardado, hoy22);
    expect(errores.fechaLimiteConfirmacion).toEqual(["La fecha límite no puede estar en el pasado."]);
  });

  it("el 22/dic, cambiar solo la hora del evento revalida también la fecha límite (ya pasada)", () => {
    const hoy22 = cdmxLocalAUtc("2026-12-22T09:00");
    const guardado = { fechaEvento: cdmxLocalAUtc("2026-12-24T13:00"), fechaLimiteConfirmacion: "2026-12-20" };
    const errores = validarFechasInvitacion(fechas({ fechaEvento: cdmxLocalAUtc("2026-12-24T14:00") }), guardado, hoy22);
    expect(errores.fechaLimiteConfirmacion).toEqual(["La fecha límite no puede estar en el pasado."]);
  });
});

describe("ceremonia e itinerario ≤ desactivación automática (siempre)", () => {
  it("evento 24/dic: hasta el 3/ene/2027 23:59 h se acepta; 4/ene 00:00 h se rechaza", () => {
    const valido = fechas({
      ceremoniaFechaHora: cdmxLocalAUtc("2026-12-23T18:00"),
      itinerario: [{ nombre: "Tornaboda", fechaHora: cdmxLocalAUtc("2027-01-03T23:59") }],
    });
    expect(validarFechasInvitacion(valido, null, hoy16dic)).toEqual({});

    const invalido = fechas({
      ceremoniaFechaHora: cdmxLocalAUtc("2027-01-04T00:00"),
      itinerario: [
        { nombre: "Recepción", fechaHora: cdmxLocalAUtc("2026-12-24T16:00") },
        { nombre: "Tornaboda", fechaHora: cdmxLocalAUtc("2027-01-04T10:00") },
      ],
    });
    const errores = validarFechasInvitacion(invalido, null, hoy16dic);
    expect(errores.ceremoniaFechaHora).toEqual([
      "La fecha de «Ceremonia» no puede ser posterior al domingo 3 de enero de 2027, 23:59 h.",
    ]);
    expect(errores.itinerario).toEqual([
      "La fecha de «Tornaboda» no puede ser posterior al domingo 3 de enero de 2027, 23:59 h.",
    ]);
  });

  it("no hay límite hacia atrás: una misa días antes se acepta", () => {
    expect(
      validarFechasInvitacion(fechas({ ceremoniaFechaHora: cdmxLocalAUtc("2026-12-01T10:00") }), null, hoy16dic),
    ).toEqual({});
  });

  it("si cambia la fecha del evento, se recalcula la desactivación", () => {
    const guardado = { fechaEvento: cdmxLocalAUtc("2026-12-24T13:00"), fechaLimiteConfirmacion: "2026-12-20" };
    const adelantado = fechas({
      fechaEvento: cdmxLocalAUtc("2026-12-20T13:00"),
      fechaLimiteConfirmacion: "2026-12-19",
      itinerario: [{ nombre: "Tornaboda", fechaHora: cdmxLocalAUtc("2027-01-02T10:00") }],
    });
    expect(validarFechasInvitacion(adelantado, guardado, hoy16dic).itinerario).toEqual([
      "La fecha de «Tornaboda» no puede ser posterior al miércoles 30 de diciembre de 2026, 23:59 h.",
    ]);
  });
});

describe("ordenarItinerario", () => {
  it("ordena por fecha y hora y desempata por orden de captura", () => {
    const momentos = [
      { nombre: "Recepción", fechaHora: cdmxLocalAUtc("2027-03-14T16:00"), ordenCaptura: 0 },
      { nombre: "Fin de la fiesta", fechaHora: cdmxLocalAUtc("2027-03-15T02:00"), ordenCaptura: 1 },
      { nombre: "Llegada", fechaHora: cdmxLocalAUtc("2027-03-14T15:00"), ordenCaptura: 2 },
      { nombre: "Brindis", fechaHora: cdmxLocalAUtc("2027-03-14T16:00"), ordenCaptura: 3 },
    ];
    expect(ordenarItinerario(momentos).map((m) => m.nombre)).toEqual([
      "Llegada",
      "Recepción",
      "Brindis",
      "Fin de la fiesta",
    ]);
  });
});
