import ExcelJS from "exceljs";

// Exportación de seguimiento (HU-24, contracts/excel.md): hoja "Seguimiento" con TODAS las
// columnas del contrato —incluye teléfono, notas, link y estado del comentario aunque no se vean
// en la lista—, en el orden del contrato. Las fechas llegan ya formateadas en hora de CDMX (módulo
// de fechas). El filtro lo aplica la consulta antes de llamar aquí.

export type FilaSeguimiento = {
  nombre: string;
  pases: number;
  telefono: string | null;
  enviado: boolean;
  ultimoEnvio: string | null;
  numeroEnvios: number;
  vistasTotales: number;
  ultimaVista: string | null;
  textoConfirmacion: string;
  pasesConfirmados: number;
  comentario: string | null;
  /** Solo con visibilidad pública; nulo en otro caso. */
  estadoComentario: string | null;
  notas: string | null;
  link: string;
};

export const COLUMNAS_SEGUIMIENTO = [
  "Nombre",
  "Pases asignados",
  "Teléfono",
  "Enviado",
  "Último envío",
  "Número de envíos",
  "Vistas",
  "Última vista",
  "Confirmación",
  "Pases confirmados",
  "Comentario",
  "Estado del comentario",
  "Notas",
  "Link",
] as const;

const ANCHOS = [28, 10, 14, 9, 26, 10, 8, 26, 14, 10, 40, 14, 30, 50];

export async function generarExcelSeguimiento(
  filas: FilaSeguimiento[],
  { comentariosPublicos }: { comentariosPublicos: boolean },
): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  libro.created = new Date();
  const hoja = libro.addWorksheet("Seguimiento", { views: [{ state: "frozen", ySplit: 1 }] });

  hoja.columns = COLUMNAS_SEGUIMIENTO.map((titulo, i) => ({ header: titulo, width: ANCHOS[i] }));
  hoja.getRow(1).font = { bold: true };

  for (const fila of filas) {
    hoja.addRow([
      fila.nombre,
      fila.pases,
      fila.telefono ?? "",
      fila.enviado ? "Sí" : "No",
      fila.ultimoEnvio ?? "",
      fila.numeroEnvios,
      fila.vistasTotales,
      fila.ultimaVista ?? "",
      fila.textoConfirmacion,
      fila.pasesConfirmados,
      fila.comentario ?? "",
      comentariosPublicos ? (fila.estadoComentario ?? "") : "",
      fila.notas ?? "",
      fila.link,
    ]);
  }
  // El teléfono se guarda como texto para conservar los 10 dígitos tal cual.
  hoja.getColumn(3).numFmt = "@";
  hoja.getColumn(11).alignment = { wrapText: true, vertical: "top" };

  return Buffer.from(await libro.xlsx.writeBuffer());
}
