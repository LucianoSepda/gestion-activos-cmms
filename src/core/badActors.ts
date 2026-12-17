import type { HistRecord } from './history';
import { codePointCompare, value } from './values';

export type Criterion = 'frecuencia' | 'detencion' | 'costo';
export const CRITERIA: { id: Criterion; label: string; unit: string }[] = [
  { id: 'frecuencia', label: 'Frecuencia', unit: 'avisos' },
  { id: 'detencion', label: 'Detención', unit: 'h' },
  { id: 'costo', label: 'Costo', unit: 'CLP' },
];
export const NO_MODE = '(Sin modo informado)';

export interface ModeStat {
  modo: string;
  avisos: number;
  downtime: number;
  cost: number;
  meanDowntime: number | null;
  records: HistRecord[];
}

/** Agrupa la cohorte cerrada filtrada por modo: avisos distintos, detención y costo (una vez por fila). */
export function modeStats(closed: HistRecord[]): ModeStat[] {
  const by = new Map<string, HistRecord[]>();
  for (const r of closed) {
    const k = r.modo || NO_MODE;
    by.set(k, [...(by.get(k) ?? []), r]);
  }
  return [...by.entries()]
    .map(([modo, records]) => {
      const avisos = new Set(records.map((r) => r.aviso)).size;
      const downtime = records.reduce((s, r) => s + (value(r.downtime) ?? 0), 0);
      const cost = records.reduce((s, r) => s + (value(r.costo) ?? 0), 0);
      return { modo, avisos, downtime, cost, meanDowntime: avisos > 0 ? downtime / avisos : null, records };
    })
    .sort((a, b) => codePointCompare(a.modo, b.modo));
}

export function metric(m: ModeStat, c: Criterion): number {
  return c === 'frecuencia' ? m.avisos : c === 'detencion' ? m.downtime : m.cost;
}

export interface ParetoRow {
  modo: string;
  value: number;
  share: number;
  cumulative: number;
  rank: number;
  isOthers?: boolean;
  othersCount?: number;
}

/**
 * Orden descendente con desempate estable por nombre de modo (orden de punto de código, igual al libro).
 * El acumulado usa el total de toda la población filtrada.
 */
export function pareto(stats: ModeStat[], c: Criterion): { rows: ParetoRow[]; total: number } {
  const sorted = [...stats].sort((a, b) => metric(b, c) - metric(a, c) || codePointCompare(a.modo, b.modo));
  const total = sorted.reduce((s, m) => s + metric(m, c), 0);
  let cum = 0;
  const rows = sorted.map((m, i) => {
    const v = metric(m, c);
    cum += v;
    return { modo: m.modo, value: v, share: total > 0 ? v / total : 0, cumulative: total > 0 ? cum / total : 0, rank: i + 1 };
  });
  if (rows.length) rows[rows.length - 1].cumulative = total > 0 ? 1 : 0;
  return { rows, total };
}

/** Diez primeros y la cola agrupada en «Otros» al final; conserva el denominador total. */
export function paretoTop(full: ParetoRow[], n = 10): ParetoRow[] {
  if (full.length <= n) return full;
  const head = full.slice(0, n);
  const tail = full.slice(n);
  const v = tail.reduce((s, r) => s + r.value, 0);
  const share = tail.reduce((s, r) => s + r.share, 0);
  return [...head, { modo: `Otros (${tail.length} modos)`, value: v, share, cumulative: full[full.length - 1].cumulative, rank: n + 1, isOthers: true, othersCount: tail.length }];
}

export type Quadrant = 'Agudo y crónico' | 'Crónico' | 'Agudo' | 'Bajo ambos cortes';

export interface JackKnifePoint extends ModeStat {
  quadrant: Quadrant | null;
  representable: boolean;
  reason?: string;
}

export interface JackKnife {
  N: number;
  Q: number;
  D: number;
  cutN: number | null;
  cutD: number | null;
  points: JackKnifePoint[];
  notRepresentable: JackKnifePoint[];
}

export const EQUALITY_RULE = 'Un valor igual al corte pertenece al grupo alto (≥ corte).';

/**
 * Jack Knife: X = avisos por modo, Y = detención media (h/aviso).
 * Cortes N/Q y D/N del mismo alcance. Igualdad → grupo alto.
 */
export function jackKnife(stats: ModeStat[]): JackKnife {
  const N = stats.reduce((s, m) => s + m.avisos, 0);
  const Q = stats.filter((m) => m.avisos > 0).length;
  const D = stats.reduce((s, m) => s + m.downtime, 0);
  const cutN = Q > 0 ? N / Q : null;
  const cutD = N > 0 ? D / N : null;
  const points: JackKnifePoint[] = stats.map((m) => {
    let quadrant: Quadrant | null = null;
    if (cutN !== null && cutD !== null && m.meanDowntime !== null) {
      const chronic = m.avisos >= cutN;
      const acute = m.meanDowntime >= cutD;
      quadrant = chronic && acute ? 'Agudo y crónico' : chronic ? 'Crónico' : acute ? 'Agudo' : 'Bajo ambos cortes';
    }
    const representable = m.avisos > 0 && m.meanDowntime !== null && m.meanDowntime > 0;
    return {
      ...m,
      quadrant,
      representable,
      reason: representable ? undefined : m.meanDowntime === 0 ? 'Detención media = 0: log(0) no existe; se informa en tabla.' : 'Sin avisos o detención no estimable.',
    };
  });
  return { N, Q, D, cutN, cutD, points, notRepresentable: points.filter((p) => !p.representable) };
}
