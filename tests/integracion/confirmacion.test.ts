import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { registrarConfirmacion } from "@/lib/confirmaciones";
import { cdmxLocalAUtc } from "@/lib/fechas";
import { generarToken } from "@/lib/tokens";
import { crearCliente, crearInvitacion, limpiarBaseDePruebas } from "@/tests/fixtures/invitaciones-vencidas";

// Confirmación con comentario único (HU-32, RN-05, RN-06, RN-14, research R10).

let token: string;
let invitadoId: string;
let invitacionId: string;
const antes = cdmxLocalAUtc("2027-02-20T12:00");

const confirmar = (datos: { asiste: boolean; pases?: number; comentario?: string | null }, ahora = antes) =>
  registrarConfirmacion({ token, asiste: datos.asiste, pases: datos.pases, comentario: datos.comentario ?? null }, ahora);

const confirmacion = () => db.confirmacion.findUniqueOrThrow({ where: { invitadoId } });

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
  token = generarToken();
  const invitado = await db.invitado.create({
    data: { invitacionId, nombre: "Familia Pérez", nombreNormalizado: "familia perez", pases: 4, token },
  });
  invitadoId = invitado.id;
});

afterAll(async () => {
  await db.$disconnect();
});

describe("registrarConfirmacion", () => {
  it("confirmar 5 de 4 pases no es posible", async () => {
    expect(await confirmar({ asiste: true, pases: 5 })).toMatchObject({ ok: false, errores: { pases: expect.any(Array) } });
    expect(await db.confirmacion.count()).toBe(0);
  });

  it("confirma con comentario y devuelve el resumen; el comentario nace PENDIENTE", async () => {
    expect(await confirmar({ asiste: true, pases: 3, comentario: "¡Felicidades!" })).toEqual({
      ok: true,
      datos: { nombre: "Familia Pérez", asiste: true, pasesConfirmados: 3, comentario: "¡Felicidades!" },
    });
    expect(await confirmacion()).toMatchObject({
      asiste: true,
      pasesConfirmados: 3,
      comentario: "¡Felicidades!",
      estadoComentario: "PENDIENTE",
      comentarioModificadoEn: antes,
    });
  });

  it("cambiar la respuesta y editar el comentario actualiza la MISMA confirmación (nunca un segundo comentario)", async () => {
    await confirmar({ asiste: true, pases: 3, comentario: "¡Felicidades!" });
    await db.confirmacion.update({ where: { invitadoId }, data: { estadoComentario: "APROBADO" } });

    const despues = cdmxLocalAUtc("2027-02-21T09:00");
    await confirmar({ asiste: false, comentario: "Lo sentimos, no podremos ir" }, despues);

    expect(await db.confirmacion.count()).toBe(1);
    expect(await confirmacion()).toMatchObject({
      asiste: false,
      pasesConfirmados: 0,
      comentario: "Lo sentimos, no podremos ir",
      estadoComentario: "PENDIENTE",
      modificadoEn: despues,
      comentarioModificadoEn: despues,
    });
  });

  it("cambiar solo la respuesta conserva el estado y la fecha del comentario", async () => {
    await confirmar({ asiste: true, pases: 3, comentario: "Hola" });
    await db.confirmacion.update({ where: { invitadoId }, data: { estadoComentario: "APROBADO" } });
    await confirmar({ asiste: true, pases: 2, comentario: "Hola" }, cdmxLocalAUtc("2027-02-22T09:00"));
    expect(await confirmacion()).toMatchObject({ pasesConfirmados: 2, estadoComentario: "APROBADO", comentarioModificadoEn: antes });
  });

  it("vaciar el comentario lo borra (estado nulo), también al rechazar", async () => {
    await confirmar({ asiste: false, comentario: "Hola" });
    await confirmar({ asiste: false, comentario: "" });
    expect(await confirmacion()).toMatchObject({ comentario: null, estadoComentario: null, comentarioModificadoEn: null });
  });

  it("abierta a las 23:59 h CDMX del día límite; cerrada a las 00:00 h del siguiente", async () => {
    expect((await confirmar({ asiste: true, pases: 1 }, cdmxLocalAUtc("2027-03-01T23:59"))).ok).toBe(true);
    expect(await confirmar({ asiste: false }, cdmxLocalAUtc("2027-03-02T00:00"))).toMatchObject({
      ok: false,
      datos: { codigo: "CERRADA" },
    });
    expect((await confirmacion()).asiste).toBe(true);
  });

  it("rechaza si la invitación está inactiva o sin sección de confirmación", async () => {
    await db.invitacion.update({ where: { id: invitacionId }, data: { modoActivacion: "INACTIVA_MANUAL" } });
    expect(await confirmar({ asiste: false })).toMatchObject({ ok: false, datos: { codigo: "INACTIVA" } });
    await db.invitacion.update({ where: { id: invitacionId }, data: { modoActivacion: "AUTOMATICO", secConfirmacion: false } });
    expect(await confirmar({ asiste: false })).toMatchObject({ ok: false, datos: { codigo: "SIN_SECCION" } });
  });

  it("token inexistente → no existe", async () => {
    token = generarToken();
    expect(await confirmar({ asiste: false })).toMatchObject({ ok: false, error: "Esta invitación no existe o fue retirada." });
  });

  it("envíos simultáneos del mismo link dejan una sola confirmación", async () => {
    const resultados = await Promise.all([
      confirmar({ asiste: true, pases: 2, comentario: "A" }),
      confirmar({ asiste: true, pases: 4, comentario: "B" }),
      confirmar({ asiste: false, comentario: "C" }),
    ]);
    expect(resultados.every((r) => r.ok)).toBe(true);
    expect(await db.confirmacion.count()).toBe(1);
  });
});
