import { describe, expect, it } from "vitest";
import { generarToken, PATRON_TOKEN } from "@/lib/tokens";

describe("generarToken", () => {
  it("genera 16 caracteres base62", () => {
    for (let i = 0; i < 200; i++) {
      expect(generarToken()).toMatch(PATRON_TOKEN);
    }
  });

  it("no repite tokens en 10 000 generaciones", () => {
    const tokens = new Set(Array.from({ length: 10_000 }, () => generarToken()));
    expect(tokens.size).toBe(10_000);
  });

  it("usa todo el alfabeto (no es secuencial ni sesgado a un rango)", () => {
    const caracteres = new Set(Array.from({ length: 2_000 }, () => generarToken()).join(""));
    expect(caracteres.size).toBe(62);
  });
});
