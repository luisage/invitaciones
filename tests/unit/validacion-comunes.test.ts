import { describe, expect, it } from "vitest";
import {
  casilla,
  contrasena,
  correoOpcional,
  dia,
  entero,
  fechaHora,
  montoPesos,
  montoPesosPositivo,
  telefono,
  telefonoOpcional,
  textoOpcional,
} from "@/lib/validacion/comunes";

const mensaje = (r: { error?: { issues: { message: string }[] } }) => r.error?.issues[0].message;

describe("esquemas comunes", () => {
  it("teléfono: quita espacios y guiones y exige 10 dígitos", () => {
    expect(telefono.parse("773 133-9934")).toBe("7731339934");
    expect(mensaje(telefono.safeParse("123"))).toBe("El teléfono debe tener 10 dígitos.");
    expect(telefonoOpcional.parse("")).toBeNull();
  });

  it("correo opcional", () => {
    expect(correoOpcional.parse("")).toBeNull();
    expect(correoOpcional.parse(" Ana@Correo.mx ")).toBe("ana@correo.mx");
    expect(correoOpcional.safeParse("ana").success).toBe(false);
  });

  it("día y fecha-hora válidos", () => {
    expect(dia.safeParse("2027-02-30").success).toBe(false);
    expect(dia.parse("2027-03-01")).toBe("2027-03-01");
    expect(fechaHora.parse("2027-03-14T13:00")).toBe("2027-03-14T13:00");
    expect(fechaHora.safeParse("2027-03-14").success).toBe(false);
  });

  it("montos en pesos → centavos", () => {
    expect(montoPesos.parse("1,234.5")).toBe(123450);
    expect(montoPesos.safeParse("1.234").success).toBe(false);
    expect(montoPesosPositivo.safeParse("0").success).toBe(false);
  });

  it("contraseña de al menos 8 caracteres (RN-16)", () => {
    expect(mensaje(contrasena.safeParse("1234567"))).toBe(
      "La contraseña debe tener al menos 8 caracteres.",
    );
    expect(contrasena.safeParse("12345678").success).toBe(true);
  });

  it("utilidades de formulario", () => {
    expect(textoOpcional(5).parse("  ")).toBeNull();
    expect(entero(1, 300).parse("4")).toBe(4);
    expect(entero(1, 300).safeParse("0").success).toBe(false);
    expect(casilla.parse(undefined)).toBe(false);
    expect(casilla.parse("on")).toBe(true);
  });
});
