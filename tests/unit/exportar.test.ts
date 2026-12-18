import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { COLUMNAS_SEGUIMIENTO, generarExcelSeguimiento, type FilaSeguimiento } from "@/lib/excel/exportar";

// Exportación de seguimiento (HU-24, contracts/excel.md).

const perez: FilaSeguimiento = {
  nombre: "Familia Pérez",
  pases: 4,
  telefono: "0551234567",
  enviado: true,
  ultimoEnvio: "jueves 17 de diciembre · 23:30 h",
  numeroEnvios: 2,
  vistasTotales: 3,
  ultimaVista: "viernes 18 de diciembre · 10:00 h",
  textoConfirmacion: "Asiste (3)",
  pasesConfirmados: 3,
  comentario: "¡Felicidades!",
  estadoComentario: "Pendiente",
  notas: "Primos",
  link: "https://ejemplo.mx/i/ana-y-luis/Ab12Cd34Ef56Gh78",
};

async function leer(buffer: Buffer) {
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(buffer as unknown as ArrayBuffer);
  const hoja = libro.getWorksheet("Seguimiento")!;
  const filas: unknown[][] = [];
  hoja.eachRow((fila) => filas.push((fila.values as unknown[]).slice(1)));
  return filas;
}

describe("generarExcelSeguimiento", () => {
  it("hoja «Seguimiento» con todas las columnas del contrato, en orden", async () => {
    const [encabezados] = await leer(await generarExcelSeguimiento([perez], { comentariosPublicos: true }));
    expect(encabezados).toEqual([...COLUMNAS_SEGUIMIENTO]);
  });

  it("incluye teléfono (como texto), notas, link, confirmación y estado del comentario", async () => {
    const [, fila] = await leer(await generarExcelSeguimiento([perez], { comentariosPublicos: true }));
    expect(fila).toEqual([
      "Familia Pérez",
      4,
      "0551234567",
      "Sí",
      "jueves 17 de diciembre · 23:30 h",
      2,
      3,
      "viernes 18 de diciembre · 10:00 h",
      "Asiste (3)",
      3,
      "¡Felicidades!",
      "Pendiente",
      "Primos",
      "https://ejemplo.mx/i/ana-y-luis/Ab12Cd34Ef56Gh78",
    ]);
  });

  it("con visibilidad privada no exporta el estado del comentario", async () => {
    const [, fila] = await leer(await generarExcelSeguimiento([perez], { comentariosPublicos: false }));
    expect(fila[11] ?? "").toBe("");
    expect(fila[10]).toBe("¡Felicidades!");
  });

  it("sin filas solo lleva encabezados", async () => {
    expect(await leer(await generarExcelSeguimiento([], { comentariosPublicos: true }))).toHaveLength(1);
  });
});
