import { z } from "zod";
import { describe, expect, it } from "vitest";
import { esquemaContacto } from "@/lib/validacion/contacto";
import { esquemaTrabajo } from "@/lib/validacion/publico-admin";

// Formulario de contacto (HU-01) y trabajos realizados (HU-15).

const valido = { nombre: "Ana López", telefono: "55 1234-5678", correo: "", tipoEvento: "BODA", mensaje: "Quiero cotizar", sitio: "" };

describe("esquemaContacto", () => {
  it("acepta datos válidos y limpia el teléfono; correo vacío = null", () => {
    expect(esquemaContacto.parse(valido)).toMatchObject({ telefono: "5512345678", correo: null, tipoEvento: "BODA" });
  });

  it("campos obligatorios vacíos → error por campo", () => {
    const resultado = esquemaContacto.safeParse({ nombre: "", telefono: "", tipoEvento: "", mensaje: "" });
    expect(resultado.success).toBe(false);
    const errores = z.flattenError(resultado.error!).fieldErrors;
    expect(Object.keys(errores).sort()).toEqual(["mensaje", "nombre", "telefono", "tipoEvento"]);
  });

  it("nombre de 1 letra, correo inválido y mensaje de más de 1000 → errores", () => {
    const resultado = esquemaContacto.safeParse({ ...valido, nombre: "A", correo: "ana@", mensaje: "x".repeat(1001) });
    expect(Object.keys(z.flattenError(resultado.error!).fieldErrors).sort()).toEqual(["correo", "mensaje", "nombre"]);
  });
});

describe("esquemaTrabajo", () => {
  it("link opcional: vacío = null; si existe, debe ser http(s)", () => {
    const base = { imagenId: "img1", titulo: "Boda de Ana", tipoEvento: "BODA" };
    expect(esquemaTrabajo.parse({ ...base, url: "" })).toMatchObject({ url: null, trabajoId: null });
    expect(esquemaTrabajo.safeParse({ ...base, url: "javascript:alert(1)" }).success).toBe(false);
    expect(esquemaTrabajo.parse({ ...base, url: "https://ejemplo.mx/i/ana" }).url).toBe("https://ejemplo.mx/i/ana");
  });

  it("sin imagen → «Sube la imagen del trabajo.»", () => {
    const resultado = esquemaTrabajo.safeParse({ imagenId: "", titulo: "X", tipoEvento: "BODA" });
    expect(z.flattenError(resultado.error!).fieldErrors.imagenId).toEqual(["Sube la imagen del trabajo."]);
  });
});
