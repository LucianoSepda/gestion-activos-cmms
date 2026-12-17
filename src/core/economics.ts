import type { HistRecord } from './history';
import type { Treatment } from './attachments';
import { value, type Parsed } from './values';

export interface Assumptions {
  rf: number | null;
  rd: number | null;
  s: number | null;
  m: number | null;
  ctrat: number | null;
}

export const ASSUMPTION_LABELS: Record<keyof Assumptions, { label: string; unit: string; fraction: boolean; field: string }> = {
  rf: { label: 'Reducción de frecuencia rf', unit: 'fracción 0–1', fraction: true, field: 'Reduccion_frecuencia_fraccion' },
  rd: { label: 'Reducción de detención media rd', unit: 'fracción 0–1', fraction: true, field: 'Reduccion_detencion_media_fraccion' },
  s: { label: 'Fracción productiva s', unit: 'fracción 0–1', fraction: true, field: 'Fraccion_detencion_con_perdida_productiva' },
  m: { label: 'Margen perdido m', unit: 'CLP/h', fraction: false, field: 'Margen_perdido_CLP_por_h' },
  ctrat: { label: 'Costo anual del tratamiento Ctrat', unit: 'CLP/año', fraction: false, field: 'Costo_anual_tratamiento_CLP' },
};

export function assumptionsFrom(t: Treatment): Assumptions {
  const v = (p: Parsed<number>) => value(p);
  return { rf: v(t.rf), rd: v(t.rd), s: v(t.s), m: v(t.m), ctrat: v(t.ctrat) };
}

export interface Baseline {
  avisos: number;
  H0: number;
  C0: number;
  records: HistRecord[];
}

/** H0 y C0 de la cohorte cerrada del mismo equipo y modo (sin filtros de pantalla). */
export function baseline(closed: HistRecord[], equipo: string, modo: string): Baseline {
  const records = closed.filter((r) => r.equipo === equipo && r.modo === modo);
  return {
    avisos: new Set(records.map((r) => r.aviso)).size,
    H0: records.reduce((s, r) => s + (value(r.downtime) ?? 0), 0),
    C0: records.reduce((s, r) => s + (value(r.costo) ?? 0), 0),
    records,
  };
}

export interface EconResult {
  status: 'ok' | 'no_estimable';
  problems: string[];
  H0: number;
  C0: number;
  H1: number | null;
  L0: number | null;
  L1: number | null;
  benefit: number | null;
}

/**
 * H1 = H0·(1−rf)·(1−rd); L0 = C0 + s·H0·m; L1 = C0·(1−rf) + s·H1·m; Beneficio = L0 − L1 − Ctrat.
 * Sin redondeo intermedio. Un cero válido calcula; una entrada ausente impide estimar.
 */
export function evaluate(H0: number, C0: number, a: Assumptions): EconResult {
  const problems: string[] = [];
  (Object.keys(ASSUMPTION_LABELS) as (keyof Assumptions)[]).forEach((k) => {
    const v = a[k];
    const def = ASSUMPTION_LABELS[k];
    if (v === null || v === undefined || Number.isNaN(v)) problems.push(`Falta ${def.label} (${def.field}).`);
    else if (def.fraction && (v < 0 || v > 1)) problems.push(`${def.label} = ${v} fuera de 0–1.`);
    else if (!def.fraction && v < 0) problems.push(`${def.label} negativo.`);
  });
  if (problems.length) return { status: 'no_estimable', problems, H0, C0, H1: null, L0: null, L1: null, benefit: null };
  const { rf, rd, s, m, ctrat } = a as Required<{ [K in keyof Assumptions]: number }>;
  const H1 = H0 * (1 - rf) * (1 - rd);
  const L0 = C0 + s * H0 * m;
  const L1 = C0 * (1 - rf) + s * H1 * m;
  return { status: 'ok', problems, H0, C0, H1, L0, L1, benefit: L0 - L1 - ctrat };
}
