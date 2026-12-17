import Papa from 'papaparse';

export interface CsvRow {
  /** Número de registro de datos (1 = primera fila después del encabezado). */
  row: number;
  /** Valores tal como vienen en el archivo, por encabezado original. */
  values: Record<string, string>;
}

export interface CsvTable {
  file: string;
  headers: string[];
  rows: CsvRow[];
  errors: string[];
  hadBom: boolean;
}

/** Lee CSV separado por coma, UTF-8 con o sin BOM, respetando comillas y vacíos. */
export function parseCsv(text: string, file: string): CsvTable {
  const hadBom = text.charCodeAt(0) === 0xfeff;
  const clean = hadBom ? text.slice(1) : text;
  const res = Papa.parse<string[]>(clean, {
    header: false,
    delimiter: ',',
    skipEmptyLines: true,
  });
  const errors = res.errors.map((e) => `Fila ${e.row !== undefined ? e.row + 1 : '?'}: ${e.message}`);
  const data = res.data;
  if (data.length === 0) return { file, headers: [], rows: [], errors: [...errors, 'Archivo vacío'], hadBom };
  const headers = data[0].map((h) => h.replace(/^﻿/, '').trim().normalize('NFC'));
  const rows: CsvRow[] = [];
  for (let i = 1; i < data.length; i++) {
    const rec = data[i];
    if (rec.length !== headers.length) {
      errors.push(`Registro ${i}: ${rec.length} campos; se esperaban ${headers.length}`);
    }
    const values: Record<string, string> = {};
    headers.forEach((h, j) => {
      values[h] = rec[j] ?? '';
    });
    rows.push({ row: i, values });
  }
  return { file, headers, rows, errors, hadBom };
}

/** Serializa filas a CSV (UTF-8 con BOM para que Excel respete tildes). */
export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const body = Papa.unparse({ fields: headers, data: rows.map((r) => r.map((v) => (v === null || v === undefined ? '' : v))) });
  return '﻿' + body;
}
