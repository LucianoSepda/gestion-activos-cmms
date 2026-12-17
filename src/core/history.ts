import type { CsvTable } from './csv';
import { SOURCE_BY_ID, mapHeaders } from './sources';
import { normalizeText, parseDmyDateTime, parseNumber, value, type Parsed } from './values';

export const BUSINESS_FIELDS = SOURCE_BY_ID['00'].fields.map((f) => f.name);
const NUM_FIELDS = ['Downtime_h', 'Horas_mano_obra', 'Costo_repuestos_CLP', 'Costo_externo_CLP', 'Costo_total_CLP', 'Duración_OT_h'] as const;
const DATE_FIELDS = ['Fecha_creación', 'Fecha_inicio', 'Fecha_fin'] as const;

export interface HistRecord {
  /** archivo#fila — identificador de trazabilidad (no participa en duplicados). */
  id: string;
  file: string;
  row: number;
  raw: Record<string, string>;
  /** Copia tipificada en texto: sin apóstrofe inicial y con espacios normalizados. */
  t: Record<string, string>;
  ot: string;
  aviso: string;
  equipo: string;
  area: string;
  familia: string;
  tipo: string;
  planificado: string;
  modo: string;
  estado: string;
  creacion: Parsed<number>;
  inicio: Parsed<number>;
  fin: Parsed<number>;
  downtime: Parsed<number>;
  hh: Parsed<number>;
  costo: Parsed<number>;
  duracion: Parsed<number>;
  dupKey: string;
}

export type ExclusionReason = 'Duplicado exacto' | 'Fin anterior al inicio';

export interface Exclusion {
  rec: HistRecord;
  reason: ExclusionReason;
  detail: string;
  affects: string;
}

export interface Observation {
  rec: HistRecord;
  type: string;
  detail: string;
  affects: string;
}

export interface QualityResult {
  received: number;
  records: HistRecord[];
  treated: HistRecord[];
  exclusions: Exclusion[];
  observations: Observation[];
  duplicates: number;
  inverted: number;
  headerIssues: string[];
  counts: Record<string, number>;
}

export function typeHistory(table: CsvTable): { records: HistRecord[]; headerIssues: string[] } {
  const def = SOURCE_BY_ID['00'];
  const { map, missing } = mapHeaders(table, def);
  const headerIssues = missing.map((m) => `${table.file}: falta el campo «${m}»`);
  const records = table.rows.map((r) => {
    const raw: Record<string, string> = {};
    const t: Record<string, string> = {};
    for (const f of BUSINESS_FIELDS) {
      const real = map[f];
      raw[f] = real !== undefined ? r.values[real] ?? '' : '';
      t[f] = normalizeText(raw[f]);
    }
    const rec: HistRecord = {
      id: `${table.file}#${r.row}`,
      file: table.file,
      row: r.row,
      raw,
      t,
      ot: t['OT'],
      aviso: t['Aviso'],
      equipo: t['Equipo'],
      area: t['Área'],
      familia: t['Tipo_equipo'],
      tipo: t['Tipo_mantenimiento'],
      planificado: t['Planificado'],
      modo: t['Modo_falla'],
      estado: t['Estado'],
      creacion: parseDmyDateTime(t['Fecha_creación']),
      inicio: parseDmyDateTime(t['Fecha_inicio']),
      fin: parseDmyDateTime(t['Fecha_fin']),
      downtime: parseNumber(t['Downtime_h']),
      hh: parseNumber(t['Horas_mano_obra']),
      costo: parseNumber(t['Costo_total_CLP']),
      duracion: parseNumber(t['Duración_OT_h']),
      dupKey: BUSINESS_FIELDS.map((f) => t[f]).join('\u001f'),
    };
    return rec;
  });
  return { records, headerIssues };
}

/**
 * Reglas P01:
 * 1. Duplicado exacto: mismos 25 campos de negocio normalizados (sin archivo ni fila). Se conserva la primera aparición.
 * 2. Fin anterior al inicio: se excluye de la base tratada y se conserva con su motivo.
 * 3. Fechas iguales y registros sin fin se mantienen con observación.
 * 4. Detención > duración de OT: observación; el cálculo principal usa las horas registradas.
 */
export function assessQuality(records: HistRecord[], headerIssues: string[] = []): QualityResult {
  const exclusions: Exclusion[] = [];
  const observations: Observation[] = [];
  const treated: HistRecord[] = [];
  const seenKey = new Map<string, HistRecord>();
  const seenOt = new Map<string, HistRecord>();
  let duplicates = 0;
  let inverted = 0;
  const counts: Record<string, number> = {};
  const obs = (rec: HistRecord, type: string, detail: string, affects: string) => {
    observations.push({ rec, type, detail, affects });
    counts[type] = (counts[type] ?? 0) + 1;
  };

  for (const rec of records) {
    const first = seenKey.get(rec.dupKey);
    if (first) {
      duplicates++;
      exclusions.push({
        rec,
        reason: 'Duplicado exacto',
        detail: `Igual en los 25 campos a ${first.id}. Se cuenta una vez.`,
        affects: 'Filas tratadas, cohorte, Pareto y Jack Knife',
      });
      continue;
    }
    seenKey.set(rec.dupKey, rec);

    const ini = value(rec.inicio);
    const fin = value(rec.fin);
    if (ini !== null && fin !== null && fin < ini) {
      inverted++;
      exclusions.push({
        rec,
        reason: 'Fin anterior al inicio',
        detail: `Inicio ${rec.t['Fecha_inicio']} y fin ${rec.t['Fecha_fin']}.`,
        affects: 'Base tratada: no participa en cohorte ni indicadores',
      });
      continue;
    }
    treated.push(rec);

    if (rec.ot !== '') {
      const prev = seenOt.get(rec.ot);
      if (prev) obs(rec, 'OT repetida con contenido distinto', `Comparte OT ${rec.ot} con ${prev.id}; no es copia exacta. Requiere revisión.`, 'Conteos por OT');
      else seenOt.set(rec.ot, rec);
    }
    if (ini !== null && fin !== null && fin === ini) obs(rec, 'Inicio y fin iguales', 'Se conserva.', 'Duración calendario');
    if (rec.fin.status === 'absent') obs(rec, 'Sin fecha de fin', 'Se conserva; no acredita cierre.', 'Cierre de cohorte (queda pendiente si es candidato)');
    for (const f of DATE_FIELDS) {
      const p = f === 'Fecha_creación' ? rec.creacion : f === 'Fecha_inicio' ? rec.inicio : rec.fin;
      if (p.status === 'invalid') obs(rec, 'Fecha inválida', `${f} = «${p.raw}»`, 'Cohorte y tendencia');
    }
    if (rec.creacion.status === 'absent') obs(rec, 'Dato ausente', 'Fecha_creación vacía', 'Cohorte y tendencia');
    for (const f of NUM_FIELDS) {
      const p = parseNumber(rec.t[f]);
      if (p.status === 'invalid') obs(rec, 'Número inválido', `${f} = «${p.raw}»`, 'Sumas de horas o costos');
    }
    const dt = value(rec.downtime);
    const du = value(rec.duracion);
    if (dt !== null && du !== null && dt > du) {
      obs(rec, 'Detención mayor que duración de OT', `Downtime_h ${rec.t['Downtime_h']} > Duración_OT_h ${rec.t['Duración_OT_h']}. Se conservan las horas registradas.`, 'Detención de cohorte (sensibilidad aparte)');
    }
    if (rec.tipo.toLowerCase() === 'correctivo' && (rec.aviso === '' || rec.modo === '')) {
      obs(rec, 'Correctivo sin aviso o modo', rec.aviso === '' ? 'Aviso vacío' : 'Modo_falla vacío', 'Cohorte y Pareto');
    }
  }
  return { received: records.length, records, treated, exclusions, observations, duplicates, inverted, headerIssues, counts };
}
