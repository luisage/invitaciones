import { describe, expect, it } from "vitest";
import { centavosAPesos, formatearMxn, pesosACentavos } from "@/lib/dinero";

describe("formatearMxn", () => {
  it("formatea en pesos mexicanos con separador de miles y 2 decimales", () => {
    expect(formatearMxn(123400)).toBe("$1,234.00");
    expect(formatearMxn(0)).toBe("$0.00");
    expect(formatearMxn(5)).toBe("$0.05");
    expect(formatearMxn(150000050)).toBe("$1,500,000.50");
  });

  it("muestra el signo en saldos negativos", () => {
    expect(formatearMxn(-50000)).toBe("-$500.00");
  });
});

describe("conversión pesos ↔ centavos", () => {
  it("convierte texto o número en pesos a centavos sin errores de punto flotante", () => {
    expect(pesosACentavos("1234.56")).toBe(123456);
    expect(pesosACentavos("0.1")).toBe(10);
    expect(pesosACentavos(19.99)).toBe(1999);
    expect(pesosACentavos("1,500")).toBe(150000);
    expect(pesosACentavos("$2,000.5")).toBe(200050);
  });

  it("rechaza montos con más de 2 decimales o inválidos", () => {
    expect(() => pesosACentavos("1.234")).toThrow();
    expect(() => pesosACentavos("abc")).toThrow();
    expect(() => pesosACentavos("")).toThrow();
  });

  it("centavosAPesos devuelve el valor para un input", () => {
    expect(centavosAPesos(123456)).toBe("1234.56");
    expect(centavosAPesos(100)).toBe("1.00");
  });
});
