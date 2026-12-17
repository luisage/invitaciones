import { describe, expect, it } from "vitest";
import { hashearContrasena, verificarContrasena } from "@/lib/auth/contrasenas";

describe("contraseñas (argon2id)", () => {
  it("genera un hash argon2id que verifica solo la contraseña correcta", async () => {
    const hash = await hashearContrasena("secreta-123");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(hash).not.toContain("secreta-123");
    expect(await verificarContrasena(hash, "secreta-123")).toBe(true);
    expect(await verificarContrasena(hash, "secreta-124")).toBe(false);
  });

  it("un hash inválido no lanza error, solo no verifica", async () => {
    expect(await verificarContrasena("no-es-un-hash", "x")).toBe(false);
  });
});
