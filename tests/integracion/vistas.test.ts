import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { cdmxLocalAUtc } from "@/lib/fechas";
import { generarToken } from "@/lib/tokens";
import { registrarVistaEnBd } from "@/lib/vistas";
import { crearCliente, crearInvitacion, limpiarBaseDePruebas } from "@/tests/fixtures/invitaciones-vencidas";

// Registro de vistas (HU-34): recargas del mismo visitante en menos de 30 min cuentan una vez.

let token: string;
let invitacionId: string;
const ahora = cdmxLocalAUtc("2027-02-20T12:00");
const minutos = (m: number) => new Date(ahora.getTime() + m * 60_000);
const invitado = () => db.invitado.findUniqueOrThrow({ where: { token }, select: { vistasTotales: true, ultimaVistaEn: true } });

beforeEach(async () => {
  await limpiarBaseDePruebas(db);
  const { clienteId } = await crearCliente(db, { usuario: "ana" });
  invitacionId = (await crearInvitacion(db, { clienteId, slug: "ana-y-luis", evento: "2027-03-14T13:00", limite: "2027-03-01" })).id;
  token = generarToken();
  await db.invitado.create({ data: { invitacionId, nombre: "Familia Pérez", nombreNormalizado: "familia perez", pases: 4, token } });
});

afterAll(async () => {
  await db.$disconnect();
});

describe("registrarVistaEnBd", () => {
  it("abrir y recargar a los 10 minutos cuenta una sola vista", async () => {
    expect(await registrarVistaEnBd(token, "visitante-a", ahora)).toEqual({ registrada: true });
    expect(await registrarVistaEnBd(token, "visitante-a", minutos(10))).toEqual({ registrada: false });
    expect(await invitado()).toEqual({ vistasTotales: 1, ultimaVistaEn: ahora });
  });

  it("después de 30 minutos cuenta otra vista y actualiza la última", async () => {
    await registrarVistaEnBd(token, "visitante-a", ahora);
    expect(await registrarVistaEnBd(token, "visitante-a", minutos(31))).toEqual({ registrada: true });
    expect(await invitado()).toEqual({ vistasTotales: 2, ultimaVistaEn: minutos(31) });
    expect(await db.vista.count()).toBe(2);
  });

  it("otra persona (otro visitante) en los mismos 30 minutos sí cuenta", async () => {
    await registrarVistaEnBd(token, "visitante-a", ahora);
    expect(await registrarVistaEnBd(token, "visitante-b", minutos(5))).toEqual({ registrada: true });
    expect((await invitado()).vistasTotales).toBe(2);
  });

  it("aperturas simultáneas del mismo visitante cuentan una vez", async () => {
    await Promise.all(Array.from({ length: 5 }, () => registrarVistaEnBd(token, "visitante-a", ahora)));
    expect((await invitado()).vistasTotales).toBe(1);
  });

  it("token inexistente o invitación inactiva no registran nada", async () => {
    expect(await registrarVistaEnBd(generarToken(), "visitante-a", ahora)).toEqual({ registrada: false });
    await db.invitacion.update({ where: { id: invitacionId }, data: { modoActivacion: "INACTIVA_MANUAL" } });
    expect(await registrarVistaEnBd(token, "visitante-a", ahora)).toEqual({ registrada: false });
    expect(await db.vista.count()).toBe(0);
  });

  it("eliminar al invitado borra sus vistas (cascada)", async () => {
    await registrarVistaEnBd(token, "visitante-a", ahora);
    await db.invitado.delete({ where: { token } });
    expect(await db.vista.count()).toBe(0);
  });
});
