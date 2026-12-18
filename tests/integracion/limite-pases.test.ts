import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { guardarInvitadoEnBd } from "@/lib/invitados";
import { PATRON_TOKEN } from "@/lib/tokens";
import { crearCliente, crearInvitacion, limpiarBaseDePruebas } from "@/tests/fixtures/invitaciones-vencidas";

// Límite de 300 pases con altas simultáneas (RN-12, research R22, SC-007).

let invitacionId: string;

function invitado(nombre: string, pases: number, invitadoId: string | null = null) {
  return { invitacionId, invitadoId, nombre, pases, telefono: null, notas: null };
}

async function sumaPases() {
  const suma = await db.invitado.aggregate({ where: { invitacionId }, _sum: { pases: true } });
  return suma._sum.pases ?? 0;
}

beforeEach(async () => {
  await limpiarBaseDePruebas(db);
  const { clienteId } = await crearCliente(db, { usuario: "ana" });
  const invitacion = await crearInvitacion(db, {
    clienteId,
    slug: "ana-y-luis",
    evento: "2027-03-14T13:00",
    limite: "2027-03-01",
  });
  invitacionId = invitacion.id;
});

afterAll(async () => {
  await db.$disconnect();
});

describe("guardarInvitadoEnBd", () => {
  it("dos altas simultáneas no superan 300: entra una y la otra recibe los disponibles", async () => {
    await guardarInvitadoEnBd(invitado("Base", 290));

    const [a, b] = await Promise.all([
      guardarInvitadoEnBd(invitado("Familia A", 8)),
      guardarInvitadoEnBd(invitado("Familia B", 8)),
    ]);

    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    const rechazada = [a, b].find((r) => !r.ok);
    expect(rechazada).toMatchObject({
      ok: false,
      error: "Solo quedan 2 pases disponibles (máximo 300 por invitación).",
      datos: { codigo: "LIMITE_PASES", disponibles: 2 },
    });
    expect(await sumaPases()).toBe(298);
  });

  it("muchas altas simultáneas se detienen exactamente en 300", async () => {
    await guardarInvitadoEnBd(invitado("Base", 280));
    const resultados = await Promise.all(
      Array.from({ length: 8 }, (_, i) => guardarInvitadoEnBd(invitado(`Familia ${i}`, 5))),
    );
    expect(resultados.filter((r) => r.ok)).toHaveLength(4);
    expect(await sumaPases()).toBe(300);
  });

  it("296 + 6 → rechazado con 4 disponibles; con 300 → 0 disponibles", async () => {
    await guardarInvitadoEnBd(invitado("Base", 296));
    expect(await guardarInvitadoEnBd(invitado("Seis", 6))).toMatchObject({ ok: false, datos: { disponibles: 4 } });
    expect((await guardarInvitadoEnBd(invitado("Cuatro", 4))).ok).toBe(true);
    expect(await guardarInvitadoEnBd(invitado("Uno", 1))).toMatchObject({
      ok: false,
      error: "Solo quedan 0 pases disponibles (máximo 300 por invitación).",
    });
  });

  it("editar descuenta los pases anteriores del invitado", async () => {
    await guardarInvitadoEnBd(invitado("Base", 290));
    const editado = await guardarInvitadoEnBd(invitado("Familia Pérez", 6));
    if (!editado.ok) throw new Error(editado.error);
    const id = editado.datos.id;

    expect((await guardarInvitadoEnBd(invitado("Familia Pérez", 10, id))).ok).toBe(true);
    expect(await guardarInvitadoEnBd(invitado("Familia Pérez", 11, id))).toMatchObject({
      ok: false,
      datos: { disponibles: 10 },
    });
  });

  it("no permite bajar los pases por debajo de los confirmados (RN-05)", async () => {
    const creado = await guardarInvitadoEnBd(invitado("Familia Pérez", 4));
    if (!creado.ok) throw new Error(creado.error);
    await db.confirmacion.create({
      data: { invitadoId: creado.datos.id, asiste: true, pasesConfirmados: 3, modificadoEn: new Date() },
    });
    expect(await guardarInvitadoEnBd(invitado("Familia Pérez", 2, creado.datos.id))).toMatchObject({
      ok: false,
      error: "Este invitado ya confirmó 3 pases; no puedes asignarle menos.",
    });
    expect((await guardarInvitadoEnBd(invitado("Familia Pérez", 3, creado.datos.id))).ok).toBe(true);
  });

  it("al crear genera un token de 16 base62 y guarda el nombre normalizado", async () => {
    const creado = await guardarInvitadoEnBd(invitado("  Familia  PÉREZ ", 2));
    if (!creado.ok) throw new Error(creado.error);
    const guardado = await db.invitado.findUniqueOrThrow({ where: { id: creado.datos.id } });
    expect(guardado.token).toMatch(PATRON_TOKEN);
    expect(guardado.nombreNormalizado).toBe("familia perez");
  });

  it("eliminar un invitado borra en cascada su confirmación", async () => {
    const creado = await guardarInvitadoEnBd(invitado("Familia Pérez", 4));
    if (!creado.ok) throw new Error(creado.error);
    await db.confirmacion.create({
      data: { invitadoId: creado.datos.id, asiste: false, pasesConfirmados: 0, modificadoEn: new Date() },
    });
    await db.invitado.delete({ where: { id: creado.datos.id } });
    expect(await db.confirmacion.count()).toBe(0);
  });
});
