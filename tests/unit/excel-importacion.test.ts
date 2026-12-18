import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  ERRORES,
  ERRORES_GENERALES,
  generarPlantilla,
  leerArchivo,
  mensajeSobran,
  validarFilas,
  type FilaLeida,
} from "@/lib/excel/importar";

// Importación de invitados (HU-22, contracts/excel.md).

async function xlsx(filas: unknown[][], hoja = "Invitados"): Promise<Uint8Array> {
  const libro = new ExcelJS.Workbook();
  const h = libro.addWorksheet(hoja);
  filas.forEach((fila) => h.addRow(fila));
  return new Uint8Array(await libro.xlsx.writeBuffer());
}

const ENC = ["Nombre", "Pases", "Teléfono", "Notas"];
const sinDuplicados = { nombresExistentes: new Set<string>(), pasesActuales: 0 };
const fila = (n: number, nombre: string, pases: string, telefono = "", notas = ""): FilaLeida => ({ fila: n, nombre, pases, telefono, notas });

describe("plantilla", () => {
  it("hoja «Invitados» con los encabezados exactos y se puede volver a leer", async () => {
    const plantilla = new Uint8Array(await generarPlantilla());
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load(plantilla as unknown as ArrayBuffer);
    expect((libro.getWorksheet("Invitados")!.getRow(1).values as unknown[]).slice(1)).toEqual(ENC);
    expect(await leerArchivo(plantilla, "plantilla.xlsx")).toEqual({ ok: true, filas: [] });
  });
});

describe("leerArchivo", () => {
  it("lee las filas e ignora las totalmente vacías", async () => {
    const archivo = await xlsx([ENC, ["Familia Pérez", 4, "55 1234 5678", "Primos"], [], ["Familia Ruiz", "2"]]);
    expect(await leerArchivo(archivo, "lista.xlsx")).toEqual({
      ok: true,
      filas: [
        { fila: 2, nombre: "Familia Pérez", pases: "4", telefono: "55 1234 5678", notas: "Primos" },
        { fila: 4, nombre: "Familia Ruiz", pases: "2", telefono: "", notas: "" },
      ],
    });
  });

  it("encabezados sin distinguir mayúsculas ni acentos, en cualquier orden", async () => {
    const archivo = await xlsx([["NOTAS", "telefono", "pases", "nombre"], ["", "5512345678", 3, "Ana"]]);
    const resultado = await leerArchivo(archivo, "Lista.XLSX");
    expect(resultado).toEqual({ ok: true, filas: [{ fila: 2, nombre: "Ana", pases: "3", telefono: "5512345678", notas: "" }] });
  });

  it("archivo que no es .xlsx → error general", async () => {
    const csv = new TextEncoder().encode("Nombre,Pases\nAna,2\n");
    expect(await leerArchivo(csv, "lista.csv")).toEqual({ ok: false, errorGeneral: ERRORES_GENERALES.noXlsx });
    expect(await leerArchivo(csv, "lista.xlsx")).toEqual({ ok: false, errorGeneral: ERRORES_GENERALES.noXlsx });
  });

  it("sin las columnas esperadas → error general", async () => {
    const archivo = await xlsx([["Nombre", "Pases"], ["Ana", 2]]);
    expect(await leerArchivo(archivo, "lista.xlsx")).toEqual({ ok: false, errorGeneral: ERRORES_GENERALES.columnas });
  });

  it("un ZIP que no es Excel → ilegible", async () => {
    const zipFalso = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4, 5]);
    expect(await leerArchivo(zipFalso, "lista.xlsx")).toEqual({ ok: false, errorGeneral: ERRORES_GENERALES.ilegible });
  });
});

describe("validarFilas", () => {
  it("errores por fila con su motivo", () => {
    const resultado = validarFilas(
      [
        fila(2, "Familia Pérez", "4"),
        fila(3, "", "2"),
        fila(4, "Familia Ruiz", "0"),
        fila(5, "Familia López", "dos"),
        fila(6, "Familia Gómez", "1.5"),
        fila(7, "Familia Díaz", "2", "551234567"),
        fila(8, "Familia Soto", "2", "", "x".repeat(501)),
        fila(9, "", "", "12"),
      ],
      sinDuplicados,
    );
    expect(resultado.validas.map((v) => v.fila)).toEqual([2]);
    expect(resultado.conError).toEqual([
      { fila: 3, motivos: [ERRORES.nombre] },
      { fila: 4, motivos: [ERRORES.pases] },
      { fila: 5, motivos: [ERRORES.pases] },
      { fila: 6, motivos: [ERRORES.pases] },
      { fila: 7, motivos: [ERRORES.telefono] },
      { fila: 8, motivos: [ERRORES.notas] },
      { fila: 9, motivos: [ERRORES.nombre, ERRORES.pases, ERRORES.telefono] },
    ]);
  });

  it("limpia teléfono (espacios, guiones, paréntesis) y deja nulos los opcionales vacíos", () => {
    const { validas } = validarFilas([fila(2, "  Familia   Pérez ", "4", "(55) 1234-5678"), fila(3, "Ana", "1")], sinDuplicados);
    expect(validas[0]).toMatchObject({ nombre: "Familia Pérez", nombreNormalizado: "familia perez", telefono: "5512345678", notas: null });
    expect(validas[1]).toMatchObject({ telefono: null, notas: null });
  });

  it("duplicados: en la invitación y dentro del archivo (advertencia, no error)", () => {
    const { validas, conError } = validarFilas(
      [fila(2, "FAMILIA PÉREZ", "4"), fila(3, "Familia Ruiz", "2"), fila(4, "familia ruiz", "3")],
      { nombresExistentes: new Set(["familia perez"]), pasesActuales: 0 },
    );
    expect(conError).toEqual([]);
    expect(validas.map((v) => [v.fila, v.duplicado, v.motivoDuplicado])).toEqual([
      [2, true, "Ya existe en la invitación"],
      [3, false, undefined],
      [4, true, "Se repite en el archivo (fila 3)"],
    ]);
  });

  it("280 + 30 → sobran 10; los duplicados cuentan aunque se vayan a omitir", () => {
    const resultado = validarFilas(
      [fila(2, "Familia Pérez", "15"), fila(3, "Familia Ruiz", "15"), fila(4, "Sin nombre", "")],
      { nombresExistentes: new Set(["familia perez"]), pasesActuales: 280 },
    );
    expect(resultado).toMatchObject({ pasesActuales: 280, pasesAImportar: 30, limite: 300, sobran: 10 });
    expect(mensajeSobran(10)).toBe("La importación supera el límite de 300 pases por 10 pases.");
  });

  it("sin exceso no hay `sobran`", () => {
    const resultado = validarFilas([fila(2, "Ana", "20")], { nombresExistentes: new Set(), pasesActuales: 280 });
    expect(resultado.sobran).toBeUndefined();
    expect(resultado.pasesAImportar).toBe(20);
  });
});
