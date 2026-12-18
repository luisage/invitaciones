import { z } from "zod";
import { describe, expect, it } from "vitest";
import { esquemaResena } from "@/lib/validacion/resenas";

// Reseña del servicio (HU-27): 1–5 estrellas y texto de 1 a 1000 caracteres.

describe("esquemaResena", () => {
  it("acepta de 1 a 5 estrellas con texto", () => {
    expect(esquemaResena.parse({ invitacionId: "inv1", calificacion: "5", texto: " ¡Excelente! " })).toEqual({
      invitacionId: "inv1",
      calificacion: 5,
      texto: "¡Excelente!",
    });
  });

  it("sin estrellas, 0, 6 o 4.5 → «Elige de 1 a 5 estrellas.»", () => {
    for (const calificacion of [undefined, "", "0", "6", "4.5"]) {
      const resultado = esquemaResena.safeParse({ invitacionId: "inv1", calificacion, texto: "Hola" });
      expect(z.flattenError(resultado.error!).fieldErrors.calificacion).toEqual(["Elige de 1 a 5 estrellas."]);
    }
  });

  it("texto vacío o de más de 1000 caracteres → error", () => {
    expect(esquemaResena.safeParse({ invitacionId: "inv1", calificacion: 4, texto: "   " }).success).toBe(false);
    expect(esquemaResena.safeParse({ invitacionId: "inv1", calificacion: 4, texto: "x".repeat(1001) }).success).toBe(false);
  });
});
