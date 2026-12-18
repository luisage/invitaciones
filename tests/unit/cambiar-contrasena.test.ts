import { z } from "zod";
import { describe, expect, it } from "vitest";
import { esquemaCambiarContrasena } from "@/lib/validacion/clientes";

// Cambio de contraseña (HU-28, RN-16).

const errores = (datos: Record<string, string>) => {
  const resultado = esquemaCambiarContrasena.safeParse(datos);
  return resultado.success ? {} : z.flattenError(resultado.error).fieldErrors;
};

describe("esquemaCambiarContrasena", () => {
  it("acepta la actual, una nueva de ≥ 8 y su confirmación", () => {
    expect(errores({ actual: "vieja-123", nueva: "nueva-1234", confirmar: "nueva-1234" })).toEqual({});
  });

  it("una nueva de menos de 8 caracteres se rechaza (RN-16)", () => {
    expect(errores({ actual: "vieja-123", nueva: "corta", confirmar: "corta" }).nueva).toEqual([
      "La contraseña debe tener al menos 8 caracteres.",
    ]);
  });

  it("la confirmación debe coincidir y la nueva debe ser distinta de la actual", () => {
    expect(errores({ actual: "vieja-123", nueva: "nueva-1234", confirmar: "nueva-12345" }).confirmar).toEqual([
      "Las contraseñas no coinciden.",
    ]);
    expect(errores({ actual: "misma-1234", nueva: "misma-1234", confirmar: "misma-1234" }).nueva).toEqual([
      "La contraseña nueva debe ser distinta de la actual.",
    ]);
  });

  it("campos vacíos → error por campo", () => {
    expect(Object.keys(errores({ actual: "", nueva: "", confirmar: "" })).sort()).toEqual(["actual", "confirmar", "nueva"]);
  });
});
