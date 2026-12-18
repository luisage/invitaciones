import ExcelJS from "exceljs";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { importarEnBd, previsualizarEnBd } from "@/lib/importacion";
import { generarToken, PATRON_TOKEN } from "@/lib/tokens";
import { crearCliente, crearInvitacion, limpiarBaseDePruebas } from "@/tests/fixtures/invitaciones-vencidas";

// Importación contra la BD (HU-22, RN-12): límite con todas las filas válidas y omisión de duplicados.

let invitacionId: string;

async function xlsx(filas: unknown[][]): Promise<Uint8Array> {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet("Invitados");
  [["Nombre", "Pases", "Teléfono", "Notas"], ...filas].forEach((fila) => hoja.addRow(fila));
  return new Uint8Array(await libro.xlsx.writeBuffer());
}

async function agregarInvitado(nombre: string, pases: number) {
  await db.invitado.create({
    data: { invitacionId, nombre, nombreNormalizado: nombre.toLowerCase(), pases, token: generarToken() },
  });
}

beforeEach(async () => {
  await limpiarBaseDePruebas(db);
  const { clienteId } = await crearCliente(db, { usuario: "ana" });
  invitacionId = (await crearInvitacion(db, { clienteId, slug: "ana-y-luis", evento: "2027-03-14T13:00", limite: "2027-03-01" })).id;
});

afterAll(async () => {
  await db.$disconnect();
});

describe("importación", () => {
  it("importa solo las válidas y omite los duplicados elegidos; cada uno con su token", async () => {
    await agregarInvitado("familia perez", 4);
    const archivo = await xlsx([
      ["Familia Ruiz", 2, "55 1234 5678", "Primos"],
      ["", 3],
      ["Familia Pérez", 4],
      ["Familia López", 0],
    ]);
    const vista = await previsualizarEnBd(invitacionId, archivo, "lista.xlsx");
    expect(vista).toMatchObject({ ok: true, pasesActuales: 4, pasesAImportar: 6 });
    if (!vista.ok) throw new Error();
    expect(vista.validas.map((v) => [v.fila, v.duplicado])).toEqual([[2, false], [4, true]]);
    expect(vista.conError.map((e) => e.fila)).toEqual([3, 5]);

    expect(await importarEnBd(invitacionId, archivo, "lista.xlsx", new Set([4]))).toEqual({ ok: true, datos: { importados: 1 } });
    const ruiz = await db.invitado.findFirstOrThrow({ where: { invitacionId, nombre: "Familia Ruiz" } });
    expect(ruiz).toMatchObject({ pases: 2, telefono: "5512345678", notas: "Primos", nombreNormalizado: "familia ruiz" });
    expect(ruiz.token).toMatch(PATRON_TOKEN);
    expect(await db.invitado.count({ where: { invitacionId } })).toBe(2);
  });

  it("importar de todos modos un duplicado lo agrega", async () => {
    await agregarInvitado("familia perez", 4);
    const archivo = await xlsx([["Familia Pérez", 2]]);
    expect(await importarEnBd(invitacionId, archivo, "lista.xlsx", new Set())).toEqual({ ok: true, datos: { importados: 1 } });
    expect(await db.invitado.count({ where: { invitacionId } })).toBe(2);
  });

  it("280 + 30 → no importa nada y sobran 10, aunque se omitan duplicados que suman 15", async () => {
    await agregarInvitado("familia perez", 280);
    const archivo = await xlsx([["Familia Pérez", 15], ["Familia Ruiz", 15]]);
    const resultado = await importarEnBd(invitacionId, archivo, "lista.xlsx", new Set([2]));
    expect(resultado).toEqual({
      ok: false,
      error: "La importación supera el límite de 300 pases por 10 pases.",
      datos: { codigo: "LIMITE_PASES", sobran: 10 },
    });
    expect(await db.invitado.count({ where: { invitacionId } })).toBe(1);
  });

  it("archivo sin las columnas esperadas → error general, nada importado", async () => {
    const libro = new ExcelJS.Workbook();
    libro.addWorksheet("Invitados").addRow(["Nombre", "Pases"]);
    const archivo = new Uint8Array(await libro.xlsx.writeBuffer());
    expect((await importarEnBd(invitacionId, archivo, "lista.xlsx", new Set())).ok).toBe(false);
    expect(await db.invitado.count()).toBe(0);
  });
});
