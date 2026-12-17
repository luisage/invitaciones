import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { crearSesion, invalidarSesionesDeUsuario, validarTokenSesion } from "@/lib/auth/sesion";
import { ErrorAcceso, verificarAccesoInvitacion, verificarRol } from "@/lib/auth/dal";
import { cdmxLocalAUtc, claveDiaCdmx, sumarDias } from "@/lib/fechas";
import {
  crearAdmin,
  crearCliente,
  crearInvitacion,
  crearInvitacionEventoHace11Dias,
  limpiarBaseDePruebas,
} from "@/tests/fixtures/invitaciones-vencidas";

// Permisos por rol (principio V, RN-08, RN-13, HU-12, HU-16), contra DATABASE_URL_TEST.

const ahora = new Date();
const hoy = claveDiaCdmx(ahora);

async function sesionDe(usuarioId: string) {
  const { token } = await crearSesion(usuarioId, ahora);
  const sesion = await validarTokenSesion(token, ahora);
  if (!sesion) throw new Error("La sesión de prueba debería ser válida.");
  return sesion;
}

async function codigoDe(promesa: Promise<unknown>) {
  try {
    await promesa;
    return "OK";
  } catch (error) {
    if (error instanceof ErrorAcceso) return error.codigo;
    throw error;
  }
}

function invitacionFutura(clienteId: string, slug: string) {
  return crearInvitacion(db, {
    clienteId,
    slug,
    evento: `${sumarDias(hoy, 30)}T13:00`,
    limite: sumarDias(hoy, 20),
  });
}

beforeEach(async () => {
  await limpiarBaseDePruebas(db);
});

afterAll(async () => {
  await db.$disconnect();
});

describe("acceso a invitaciones (RN-08, HU-16)", () => {
  it("un cliente no accede a invitaciones ajenas (responde como inexistente)", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const beto = await crearCliente(db, { usuario: "beto" });
    const deBeto = await invitacionFutura(beto.clienteId, "boda-beto");

    const sesionAna = await sesionDe(ana.usuarioId);
    expect(await codigoDe(verificarAccesoInvitacion(sesionAna, deBeto.id))).toBe("NO_ENCONTRADO");
    expect(
      await codigoDe(verificarAccesoInvitacion(sesionAna, deBeto.id, { escritura: true })),
    ).toBe("NO_ENCONTRADO");
  });

  it("un cliente sí accede a las suyas, para leer y escribir", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const deAna = await invitacionFutura(ana.clienteId, "boda-ana");
    const acceso = await verificarAccesoInvitacion(await sesionDe(ana.usuarioId), deAna.id, {
      escritura: true,
    });
    expect(acceso.invitacion).toMatchObject({ id: deAna.id, activa: true });
  });

  it("el administrador accede a cualquier invitación y puede escribir", async () => {
    const admin = await crearAdmin(db);
    const ana = await crearCliente(db, { usuario: "ana" });
    const deAna = await invitacionFutura(ana.clienteId, "boda-ana");
    const acceso = await verificarAccesoInvitacion(await sesionDe(admin.id), deAna.id, {
      escritura: true,
    });
    expect(acceso.sesion.rol).toBe("ADMIN");
  });

  it("una invitación inexistente responde NO_ENCONTRADO", async () => {
    const admin = await crearAdmin(db);
    expect(await codigoDe(verificarAccesoInvitacion(await sesionDe(admin.id), "no-existe"))).toBe(
      "NO_ENCONTRADO",
    );
  });

  it("sin sesión no hay acceso", async () => {
    expect(await codigoDe(verificarAccesoInvitacion(null, "cualquiera"))).toBe("NO_AUTENTICADO");
  });
});

describe("roles", () => {
  it("un cliente no ejecuta acciones de administrador", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const sesion = await sesionDe(ana.usuarioId);
    expect(() => verificarRol(sesion, ["ADMIN"])).toThrowError(ErrorAcceso);
    expect(verificarRol(sesion, ["CLIENTE"]).clienteId).toBe(ana.clienteId);
  });

  it("el administrador no tiene cliente asociado", async () => {
    const admin = await crearAdmin(db);
    const sesion = await sesionDe(admin.id);
    expect(sesion.clienteId).toBeNull();
    expect(() => verificarRol(sesion, ["CLIENTE"])).toThrowError(ErrorAcceso);
  });
});

describe("invitación inactiva (HU-12)", () => {
  it("el cliente queda en solo lectura; el administrador puede escribir", async () => {
    const admin = await crearAdmin(db);
    const ana = await crearCliente(db, { usuario: "ana" });
    const { invitacion } = await crearInvitacionEventoHace11Dias(db, ana.clienteId, ahora);
    const sesionAna = await sesionDe(ana.usuarioId);

    const lectura = await verificarAccesoInvitacion(sesionAna, invitacion.id);
    expect(lectura.invitacion.activa).toBe(false);
    expect(
      await codigoDe(verificarAccesoInvitacion(sesionAna, invitacion.id, { escritura: true })),
    ).toBe("SOLO_LECTURA");
    expect(
      await codigoDe(
        verificarAccesoInvitacion(await sesionDe(admin.id), invitacion.id, { escritura: true }),
      ),
    ).toBe("OK");
  });

  it("desactivada manualmente también es solo lectura para el cliente", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const deAna = await invitacionFutura(ana.clienteId, "boda-ana");
    await db.invitacion.update({ where: { id: deAna.id }, data: { modoActivacion: "INACTIVA_MANUAL" } });
    expect(
      await codigoDe(
        verificarAccesoInvitacion(await sesionDe(ana.usuarioId), deAna.id, { escritura: true }),
      ),
    ).toBe("SOLO_LECTURA");
  });
});

describe("sesiones (HU-02, HU-10)", () => {
  it("un usuario inactivo no tiene sesión válida y su sesión se borra", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const { token } = await crearSesion(ana.usuarioId, ahora);
    await db.usuario.update({ where: { id: ana.usuarioId }, data: { activo: false } });

    expect(await validarTokenSesion(token, ahora)).toBeNull();
    expect(await db.sesion.count({ where: { usuarioId: ana.usuarioId } })).toBe(0);
  });

  it("una sesión expirada no es válida", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const { token } = await crearSesion(ana.usuarioId, ahora);
    const en31Dias = new Date(ahora.getTime() + 31 * 24 * 60 * 60 * 1000);
    expect(await validarTokenSesion(token, en31Dias)).toBeNull();
  });

  it("la expiración se desliza con el uso", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const { token, expiraEn } = await crearSesion(ana.usuarioId, ahora);
    const en10Dias = new Date(ahora.getTime() + 10 * 24 * 60 * 60 * 1000);
    expect(await validarTokenSesion(token, en10Dias)).not.toBeNull();
    const sesion = await db.sesion.findFirstOrThrow({ where: { usuarioId: ana.usuarioId } });
    expect(sesion.expiraEn.getTime()).toBeGreaterThan(expiraEn.getTime());
  });

  it("un token inventado no es válido y en BD no se guarda el token en claro", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const { token } = await crearSesion(ana.usuarioId, ahora);
    expect(await validarTokenSesion("token-inventado", ahora)).toBeNull();
    const sesion = await db.sesion.findFirstOrThrow({ where: { usuarioId: ana.usuarioId } });
    expect(sesion.hashToken).not.toBe(token);
  });

  it("invalidarSesionesDeUsuario cierra todas (o todas menos la actual)", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const actual = await sesionDe(ana.usuarioId);
    await crearSesion(ana.usuarioId, ahora);
    await crearSesion(ana.usuarioId, ahora);

    await invalidarSesionesDeUsuario(ana.usuarioId, { sesionId: actual.sesionId });
    expect(await db.sesion.count({ where: { usuarioId: ana.usuarioId } })).toBe(1);

    await invalidarSesionesDeUsuario(ana.usuarioId);
    expect(await db.sesion.count({ where: { usuarioId: ana.usuarioId } })).toBe(0);
  });
});

describe("sin borrado de invitación ni venta (RN-13)", () => {
  function archivosTs(carpeta: string): string[] {
    return readdirSync(carpeta, { withFileTypes: true, recursive: true })
      .filter((entrada) => entrada.isFile() && entrada.name.endsWith(".ts"))
      .map((entrada) => join(entrada.parentPath, entrada.name));
  }

  it("ninguna Server Action borra Invitacion ni Venta", () => {
    const prohibido = /\b(invitacion|venta)\s*\.\s*(delete|deleteMany)\s*\(/i;
    const culpables = archivosTs(join(process.cwd(), "lib", "acciones")).filter((archivo) =>
      prohibido.test(readFileSync(archivo, "utf8")),
    );
    expect(culpables).toEqual([]);
  });

  it("borrar con Prisma una invitación con venta falla por onDelete: Restrict", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const deAna = await invitacionFutura(ana.clienteId, "boda-ana");
    await expect(db.invitacion.delete({ where: { id: deAna.id } })).rejects.toThrow();
    expect(await db.invitacion.count()).toBe(1);
  });

  it("borrar con Prisma una venta con pagos falla; un pago suelto sí se puede borrar", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    const deAna = await invitacionFutura(ana.clienteId, "boda-ana");
    const venta = await db.venta.findUniqueOrThrow({ where: { invitacionId: deAna.id } });
    const pago = await db.pago.create({
      data: {
        ventaId: venta.id,
        fecha: cdmxLocalAUtc(`${hoy}T10:00`),
        montoCentavos: 50000,
        metodo: "EFECTIVO",
      },
    });

    await expect(db.venta.delete({ where: { id: venta.id } })).rejects.toThrow();
    expect(await db.venta.count()).toBe(1);

    await db.pago.delete({ where: { id: pago.id } });
    expect(await db.pago.count()).toBe(0);
  });

  it("un cliente con invitaciones no se puede borrar (las invitaciones quedan)", async () => {
    const ana = await crearCliente(db, { usuario: "ana" });
    await invitacionFutura(ana.clienteId, "boda-ana");
    await expect(db.cliente.delete({ where: { id: ana.clienteId } })).rejects.toThrow();
  });
});
