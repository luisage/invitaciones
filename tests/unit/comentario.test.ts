import { describe, expect, it } from "vitest";
import { puedeModerar, siguienteEstadoComentario } from "@/lib/reglas/comentario";

// Transiciones del comentario único del invitado (RN-11, RN-14, data-model.md → Confirmacion).

describe("siguienteEstadoComentario", () => {
  it("comentario nuevo → PENDIENTE (también con visibilidad PRIVADOS: la regla no depende de ella)", () => {
    expect(siguienteEstadoComentario(null, "¡Felicidades!")).toEqual({
      comentario: "¡Felicidades!",
      estadoComentario: "PENDIENTE",
      cambio: true,
    });
    expect(siguienteEstadoComentario({ comentario: null, estadoComentario: null }, "Hola")).toMatchObject({
      estadoComentario: "PENDIENTE",
      cambio: true,
    });
  });

  it("editar uno APROBADO u OCULTO → vuelve a PENDIENTE", () => {
    for (const estadoComentario of ["APROBADO", "OCULTO"] as const) {
      expect(siguienteEstadoComentario({ comentario: "Hola", estadoComentario }, "Hola de nuevo")).toEqual({
        comentario: "Hola de nuevo",
        estadoComentario: "PENDIENTE",
        cambio: true,
      });
    }
  });

  it("el mismo texto no cambia el estado (cambiar solo la respuesta)", () => {
    for (const estadoComentario of ["PENDIENTE", "APROBADO", "OCULTO"] as const) {
      expect(siguienteEstadoComentario({ comentario: "Hola", estadoComentario }, "  Hola ")).toEqual({
        comentario: "Hola",
        estadoComentario,
        cambio: false,
      });
    }
  });

  it("vacío o ausente borra el comentario (estado nulo)", () => {
    expect(siguienteEstadoComentario({ comentario: "Hola", estadoComentario: "APROBADO" }, "   ")).toEqual({
      comentario: null,
      estadoComentario: null,
      cambio: true,
    });
    expect(siguienteEstadoComentario({ comentario: "Hola", estadoComentario: "PENDIENTE" }, null)).toMatchObject({
      comentario: null,
      estadoComentario: null,
    });
  });

  it("sin comentario antes ni ahora: nada cambia", () => {
    expect(siguienteEstadoComentario(null, "")).toEqual({ comentario: null, estadoComentario: null, cambio: false });
  });
});

describe("puedeModerar (HU-25)", () => {
  it("solo con visibilidad pública y con comentario", () => {
    expect(puedeModerar("PUBLICOS", "Hola")).toEqual({ ok: true });
    expect(puedeModerar("PRIVADOS", "Hola")).toEqual({ ok: false, error: "Los comentarios son privados: solo se pueden leer." });
    expect(puedeModerar("PUBLICOS", null)).toEqual({ ok: false, error: "Este invitado ya no tiene comentario." });
  });
});
