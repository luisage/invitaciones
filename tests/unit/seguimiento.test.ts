import { describe, expect, it } from "vitest";
import {
  calcularGrupos,
  cumpleFiltro,
  leerFiltro,
  textoConfirmacion,
  type DatosSeguimiento,
} from "@/lib/reglas/seguimiento";

// Grupos del resumen (HU-20) y filtros del seguimiento (HU-24).

const perez: DatosSeguimiento = { pases: 4, enviado: true, vistasTotales: 2, confirmacion: { asiste: true, pasesConfirmados: 3 } };
const lopez: DatosSeguimiento = { pases: 5, enviado: true, vistasTotales: 1, confirmacion: { asiste: false, pasesConfirmados: 0 } };
const ruiz: DatosSeguimiento = { pases: 2, enviado: true, vistasTotales: 3, confirmacion: null };
const gomez: DatosSeguimiento = { pases: 1, enviado: false, vistasTotales: 0, confirmacion: null };

describe("calcularGrupos (HU-20, escenario 4)", () => {
  it("Confirmados suma pases confirmados; Rechazados y Pendientes suman pases asignados", () => {
    expect(calcularGrupos([perez, lopez, ruiz])).toEqual({
      confirmados: { invitados: 1, pases: 3 },
      rechazados: { invitados: 1, pases: 5 },
      pendientes: { invitados: 1, pases: 2 },
    });
  });

  it("sin invitados todo es cero", () => {
    expect(calcularGrupos([])).toEqual({
      confirmados: { invitados: 0, pases: 0 },
      rechazados: { invitados: 0, pases: 0 },
      pendientes: { invitados: 0, pases: 0 },
    });
  });
});

describe("textoConfirmacion", () => {
  it("Pendiente / Asiste (N) / No asiste", () => {
    expect([ruiz, perez, lopez].map(textoConfirmacion)).toEqual(["Pendiente", "Asiste (3)", "No asiste"]);
  });
});

describe("filtros (HU-24)", () => {
  const todos = [perez, lopez, ruiz, gomez];
  const con = (filtro: Parameters<typeof cumpleFiltro>[1]) => todos.filter((i) => cumpleFiltro(i, filtro));

  it("cada filtro muestra solo los invitados de ese estado", () => {
    expect(con("pendientes")).toEqual([ruiz, gomez]);
    expect(con("confirmados")).toEqual([perez]);
    expect(con("rechazados")).toEqual([lopez]);
    expect(con("no-enviados")).toEqual([gomez]);
    expect(con("vistos-sin-confirmar")).toEqual([ruiz]);
    expect(con(null)).toEqual(todos);
  });

  it("un filtro desconocido equivale a todos", () => {
    expect(leerFiltro("confirmados")).toBe("confirmados");
    expect(leerFiltro("otro")).toBeNull();
    expect(leerFiltro(["confirmados"])).toBeNull();
    expect(leerFiltro(undefined)).toBeNull();
  });
});
