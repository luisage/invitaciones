import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { consumirEnvio } from "@/lib/limite-envios";
import { limpiarBaseDePruebas } from "@/tests/fixtures/invitaciones-vencidas";

// Límite de envíos en formularios públicos (research R9): contacto 5/h por IP.

const ahora = new Date("2027-03-01T18:00:00Z");
const minutos = (m: number) => new Date(ahora.getTime() + m * 60_000);

beforeEach(async () => {
  await limpiarBaseDePruebas(db);
});

afterAll(async () => {
  await db.$disconnect();
});

describe("consumirEnvio", () => {
  it("el 6.º envío de contacto en una hora se rechaza", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await consumirEnvio("contacto", { ip: "1.2.3.4" }, minutos(i))).permitido).toBe(true);
    }
    const sexto = await consumirEnvio("contacto", { ip: "1.2.3.4" }, minutos(10));
    expect(sexto).toEqual({ permitido: false, reintentarEn: minutos(60) });
  });

  it("otra IP tiene su propio conteo y la IP no se guarda en claro", async () => {
    for (let i = 0; i < 6; i++) await consumirEnvio("contacto", { ip: "1.2.3.4" }, ahora);
    expect((await consumirEnvio("contacto", { ip: "5.6.7.8" }, ahora)).permitido).toBe(true);
    const claves = (await db.limiteEnvio.findMany()).map((fila) => fila.clave);
    expect(claves.some((clave) => clave.includes("1.2.3.4"))).toBe(false);
  });

  it("al terminar la ventana el conteo reinicia", async () => {
    for (let i = 0; i < 6; i++) await consumirEnvio("contacto", { ip: "1.2.3.4" }, ahora);
    expect((await consumirEnvio("contacto", { ip: "1.2.3.4" }, minutos(61))).permitido).toBe(true);
  });

  it("la confirmación cuenta por token: 20 por hora", async () => {
    for (let i = 0; i < 20; i++) {
      await consumirEnvio("confirmacion", { ip: "1.2.3.4", token: "abcDEF1234567890" }, ahora);
    }
    const limite = await consumirEnvio("confirmacion", { ip: "1.2.3.4", token: "abcDEF1234567890" }, ahora);
    expect(limite.permitido).toBe(false);
    const otroToken = await consumirEnvio("confirmacion", { ip: "1.2.3.4", token: "zzzDEF1234567890" }, ahora);
    expect(otroToken.permitido).toBe(true);
  });

  it("envíos simultáneos no se saltan el límite", async () => {
    const resultados = await Promise.all(
      Array.from({ length: 10 }, () => consumirEnvio("contacto", { ip: "9.9.9.9" }, ahora)),
    );
    expect(resultados.filter((r) => r.permitido)).toHaveLength(5);
  });
});
