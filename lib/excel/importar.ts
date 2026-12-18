import ExcelJS from "exceljs";
import { MAX_PASES_INVITACION, validarLimitePases } from "@/lib/reglas/pases";
import { normalizarNombre } from "@/lib/validacion/invitados";
import { LIMITE_BYTES_IMPORTACION, mensajeSobran } from "@/lib/excel/limites";

export { LIMITE_BYTES_IMPORTACION, mensajeSobran };

// Importación de invitados desde Excel (HU-22, contracts/excel.md). Funciones puras sobre el
// archivo: plantilla, lectura y validación por fila. data-model.md → Invitado.nombre (1–120),
// Invitado.pases (entero ≥ 1), Invitado.telefono (10 dígitos), Invitado.notas (≤ 500),
// Invitado.nombreNormalizado (detección de duplicados).

export const HOJA_INVITADOS = "Invitados";
export const ENCABEZADOS = ["Nombre", "Pases", "Teléfono", "Notas"] as const;

export const ERRORES = {
  nombre: "Falta el nombre",
  nombreLargo: "El nombre excede 120 caracteres",
  pases: "Pases debe ser un número entero mayor o igual a 1",
  telefono: "El teléfono debe tener 10 dígitos",
  notas: "Las notas exceden 500 caracteres",
} as const;

export const ERRORES_GENERALES = {
  noXlsx: "El archivo debe ser un Excel (.xlsx). Descarga la plantilla y súbela con tus invitados.",
  ilegible: "No pudimos leer el archivo. Verifica que sea un Excel (.xlsx) válido.",
  pesado: "El archivo pesa más de 2 MB.",
  columnas: "El archivo no tiene las columnas esperadas: Nombre, Pases, Teléfono y Notas. Usa la plantilla.",
  vacio: "El archivo no tiene invitados.",
} as const;

export type FilaValida = {
  fila: number;
  nombre: string;
  nombreNormalizado: string;
  pases: number;
  telefono: string | null;
  notas: string | null;
  duplicado: boolean;
  /** Motivo de la advertencia de duplicado. */
  motivoDuplicado?: string;
};

export type ResultadoVistaPrevia =
  | { ok: false; errorGeneral: string }
  | {
      ok: true;
      validas: FilaValida[];
      conError: { fila: number; motivos: string[] }[];
      pasesActuales: number;
      /** Σ pases de TODAS las filas válidas, incluidas las duplicadas (RN-12, ambigüedad 5). */
      pasesAImportar: number;
      limite: typeof MAX_PASES_INVITACION;
      sobran?: number;
    };

export type FilaLeida = { fila: number; nombre: string; pases: string; telefono: string; notas: string };

// ─── Plantilla ──────────────────────────────────────────────────────────────

export async function generarPlantilla(): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  libro.created = new Date();
  const hoja = libro.addWorksheet(HOJA_INVITADOS, { views: [{ state: "frozen", ySplit: 1 }] });
  hoja.columns = [
    { header: "Nombre", width: 32 },
    { header: "Pases", width: 8 },
    { header: "Teléfono", width: 14, style: { numFmt: "@" } },
    { header: "Notas", width: 40 },
  ];
  hoja.getRow(1).font = { bold: true };

  const ayuda = libro.addWorksheet("Instrucciones");
  ayuda.getColumn(1).width = 100;
  [
    "Llena la hoja «Invitados» con una fila por invitado (persona o familia). No cambies los encabezados.",
    "Nombre: obligatorio, como aparecerá en la invitación (por ejemplo «Familia Pérez»). Máximo 120 caracteres.",
    "Pases: obligatorio, número entero de 1 en adelante.",
    "Teléfono: opcional, 10 dígitos (puedes usar espacios, guiones o paréntesis).",
    "Notas: opcional, solo tú las ves. Máximo 500 caracteres.",
    `La suma de pases de toda la invitación no puede pasar de ${MAX_PASES_INVITACION}.`,
  ].forEach((linea) => ayuda.addRow([linea]));

  return Buffer.from(await libro.xlsx.writeBuffer());
}

// ─── Lectura ────────────────────────────────────────────────────────────────

/** "Teléfono" → "telefono": se comparan sin distinguir mayúsculas ni acentos. */
function normalizarEncabezado(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
}

/** Texto de una celda de exceljs (número, texto enriquecido, fórmula, hipervínculo, fecha…). */
function textoDeCelda(valor: ExcelJS.CellValue): string {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "string") return valor;
  if (typeof valor === "number" || typeof valor === "boolean") return String(valor);
  if (valor instanceof Date) return valor.toISOString();
  if (typeof valor === "object") {
    if ("richText" in valor) return valor.richText.map((parte) => parte.text).join("");
    if ("result" in valor) return textoDeCelda(valor.result as ExcelJS.CellValue);
    if ("text" in valor) return String(valor.text);
    if ("error" in valor) return "";
  }
  return String(valor);
}

/** Un .xlsx es un ZIP: empieza con "PK\x03\x04". */
function pareceXlsx(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

export async function leerArchivo(
  bytes: Uint8Array,
  nombreArchivo: string,
): Promise<{ ok: true; filas: FilaLeida[] } | { ok: false; errorGeneral: string }> {
  if (!nombreArchivo.toLowerCase().endsWith(".xlsx") || !pareceXlsx(bytes)) {
    return { ok: false, errorGeneral: ERRORES_GENERALES.noXlsx };
  }
  if (bytes.byteLength > LIMITE_BYTES_IMPORTACION) return { ok: false, errorGeneral: ERRORES_GENERALES.pesado };

  const libro = new ExcelJS.Workbook();
  try {
    // Los tipos de exceljs piden su propio `Buffer`; un Uint8Array funciona igual en tiempo de ejecución.
    await libro.xlsx.load(bytes as unknown as ArrayBuffer);
  } catch {
    return { ok: false, errorGeneral: ERRORES_GENERALES.ilegible };
  }
  const hoja = libro.getWorksheet(HOJA_INVITADOS) ?? libro.worksheets[0];
  if (!hoja) return { ok: false, errorGeneral: ERRORES_GENERALES.columnas };

  // Fila 1 = encabezados. Las 4 columnas esperadas deben estar (en cualquier orden).
  const columnas = new Map<string, number>();
  hoja.getRow(1).eachCell((celda, numero) => {
    columnas.set(normalizarEncabezado(textoDeCelda(celda.value)), numero);
  });
  const indice = Object.fromEntries(ENCABEZADOS.map((encabezado) => [encabezado, columnas.get(normalizarEncabezado(encabezado))]));
  if (ENCABEZADOS.some((encabezado) => indice[encabezado] === undefined)) {
    return { ok: false, errorGeneral: ERRORES_GENERALES.columnas };
  }

  const filas: FilaLeida[] = [];
  hoja.eachRow({ includeEmpty: false }, (fila, numero) => {
    if (numero === 1) return;
    const valor = (encabezado: (typeof ENCABEZADOS)[number]) => textoDeCelda(fila.getCell(indice[encabezado]!).value).trim();
    const leida = { fila: numero, nombre: valor("Nombre"), pases: valor("Pases"), telefono: valor("Teléfono"), notas: valor("Notas") };
    // Filas totalmente vacías se ignoran.
    if (leida.nombre || leida.pases || leida.telefono || leida.notas) filas.push(leida);
  });
  return { ok: true, filas };
}

// ─── Validación ─────────────────────────────────────────────────────────────

/**
 * Valida cada fila, marca duplicados (nombre normalizado que ya existe en la invitación o que se
 * repite en el archivo) y calcula el límite de 300 con TODAS las filas válidas.
 */
export function validarFilas(
  filas: FilaLeida[],
  { nombresExistentes, pasesActuales }: { nombresExistentes: Set<string>; pasesActuales: number },
): Extract<ResultadoVistaPrevia, { ok: true }> {
  const validas: FilaValida[] = [];
  const conError: { fila: number; motivos: string[] }[] = [];
  const vistosEnArchivo = new Map<string, number>();

  for (const leida of filas) {
    const motivos: string[] = [];
    const nombre = leida.nombre.replace(/\s+/g, " ").trim();
    if (!nombre) motivos.push(ERRORES.nombre);
    else if (nombre.length > 120) motivos.push(ERRORES.nombreLargo);

    const pases = Number(leida.pases.replace(/,/g, ""));
    if (!leida.pases || !Number.isInteger(pases) || pases < 1) motivos.push(ERRORES.pases);

    const telefono = leida.telefono.replace(/[\s\-()]/g, "");
    if (telefono && !/^\d{10}$/.test(telefono)) motivos.push(ERRORES.telefono);

    const notas = leida.notas.trim();
    if (notas.length > 500) motivos.push(ERRORES.notas);

    if (motivos.length > 0) {
      conError.push({ fila: leida.fila, motivos });
      continue;
    }

    const nombreNormalizado = normalizarNombre(nombre);
    const filaPrevia = vistosEnArchivo.get(nombreNormalizado);
    const motivoDuplicado = nombresExistentes.has(nombreNormalizado)
      ? "Ya existe en la invitación"
      : filaPrevia !== undefined
        ? `Se repite en el archivo (fila ${filaPrevia})`
        : undefined;
    if (filaPrevia === undefined) vistosEnArchivo.set(nombreNormalizado, leida.fila);

    validas.push({
      fila: leida.fila,
      nombre,
      nombreNormalizado,
      pases,
      telefono: telefono || null,
      notas: notas || null,
      duplicado: motivoDuplicado !== undefined,
      ...(motivoDuplicado ? { motivoDuplicado } : {}),
    });
  }

  const pasesAImportar = validas.reduce((suma, fila) => suma + fila.pases, 0);
  const limite = validarLimitePases({ actual: pasesActuales, nuevos: pasesAImportar, operacion: "importacion" });
  return {
    ok: true,
    validas,
    conError,
    pasesActuales,
    pasesAImportar,
    limite: MAX_PASES_INVITACION,
    ...(!limite.ok && "sobran" in limite ? { sobran: limite.sobran } : {}),
  };
}
