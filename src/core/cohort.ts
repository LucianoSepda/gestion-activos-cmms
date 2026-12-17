import type { HistRecord } from './history';
import { dateUtc, eqText, value } from './values';

export const PERIOD_START = dateUtc(2025, 1, 1);
export const PERIOD_END = dateUtc(2026, 1, 1); // exclusivo

export interface Filters {
  area: string;
  familia: string;
  equipo: string;
}
export const NO_FILTERS: Filters = { area: '', familia: '', equipo: '' };

export function applyFilters(recs: HistRecord[], f: Filters): HistRecord[] {
  return recs.filter((r) => (!f.area || r.area === f.area) && (!f.familia || r.familia === f.familia) && (!f.equipo || r.equipo === f.equipo));
}

export function scopeLabel(f: Filters): string {
  const parts: string[] = [];
  if (f.equipo) parts.push(`Equipo ${f.equipo}`);
  if (f.familia) parts.push(`Familia ${f.familia}`);
  if (f.area) parts.push(`Área ${f.area}`);
  return parts.length ? parts.join(' · ') : 'Planta (todas las áreas y familias)';
}

export const COHORT_RULE =
  'Base tratada · Tipo_mantenimiento = Correctivo · Planificado = No · Aviso informado · 01/01/2025 ≤ Fecha_creación < 01/01/2026';
export const CLOSE_RULE = 'Estado = CERRADA y Fecha_fin válida < 01/01/2026';

export function isCandidate(r: HistRecord): boolean {
  const c = value(r.creacion);
  return eqText(r.tipo, 'Correctivo') && eqText(r.planificado, 'No') && r.aviso !== '' && c !== null && c >= PERIOD_START && c < PERIOD_END;
}

export function isClosed(r: HistRecord): boolean {
  const f = value(r.fin);
  return r.estado.toUpperCase() === 'CERRADA' && f !== null && f < PERIOD_END;
}

export interface SumInfo {
  total: number;
  rows: number;
  missing: number;
  invalid: number;
}

function sumField(recs: HistRecord[], pick: (r: HistRecord) => HistRecord['downtime']): SumInfo {
  let total = 0;
  let missing = 0;
  let invalid = 0;
  for (const r of recs) {
    const p = pick(r);
    if (p.status === 'ok') total += p.value;
    else if (p.status === 'absent') missing++;
    else invalid++;
  }
  return { total, rows: recs.length, missing, invalid };
}

export interface ModeConflict {
  aviso: string;
  modes: string[];
  ids: string[];
}

export interface Cohort {
  candidates: HistRecord[];
  closed: HistRecord[];
  pending: HistRecord[];
  avisos: number;
  pendingAvisos: number;
  downtime: SumInfo;
  cost: SumInfo;
  modes: number;
  conflicts: ModeConflict[];
}

export function buildCohort(treated: HistRecord[]): Cohort {
  const candidates = treated.filter(isCandidate);
  const closed = candidates.filter(isClosed);
  const pending = candidates.filter((r) => !isClosed(r));
  const avisoModes = new Map<string, { modes: Set<string>; ids: string[] }>();
  for (const r of closed) {
    const e = avisoModes.get(r.aviso) ?? { modes: new Set<string>(), ids: [] };
    e.modes.add(r.modo);
    e.ids.push(r.id);
    avisoModes.set(r.aviso, e);
  }
  const conflicts: ModeConflict[] = [];
  avisoModes.forEach((e, aviso) => {
    if (e.modes.size > 1) conflicts.push({ aviso, modes: [...e.modes], ids: e.ids });
  });
  const pendingAvisos = new Set(pending.map((r) => r.aviso)).size;
  const modes = new Set(closed.map((r) => r.modo || '(Sin modo informado)')).size;
  return {
    candidates,
    closed,
    pending,
    avisos: avisoModes.size,
    pendingAvisos,
    downtime: sumField(closed, (r) => r.downtime),
    cost: sumField(closed, (r) => r.costo),
    modes,
    conflicts,
  };
}

export interface TrendPoint {
  month: string;
  avisos: number;
  downtime: number;
  cost: number;
}

/** Tendencia por mes de creación de la cohorte cerrada (12 meses de 2025). */
export function monthlyTrend(closed: HistRecord[]): TrendPoint[] {
  const out: TrendPoint[] = [];
  for (let m = 1; m <= 12; m++) {
    const key = `2025-${String(m).padStart(2, '0')}`;
    const rows = closed.filter((r) => {
      const c = value(r.creacion)!;
      return new Date(c).getUTCMonth() + 1 === m;
    });
    out.push({
      month: key,
      avisos: new Set(rows.map((r) => r.aviso)).size,
      downtime: rows.reduce((s, r) => s + (value(r.downtime) ?? 0), 0),
      cost: rows.reduce((s, r) => s + (value(r.costo) ?? 0), 0),
    });
  }
  return out;
}

export interface TypeSummary {
  tipo: string;
  ot: number;
  downtime: number;
  hh: number;
  cost: number;
  share: number;
}

export const TYPE_RULE = 'Base tratada · Estado = CERRADA · creación y fin en 2025';

/** Resumen por tipo de mantenimiento: OT creadas y cerradas en 2025 (vista general, no la cohorte correctiva). */
export function typeSummary(treated: HistRecord[]): TypeSummary[] {
  const eligible = treated.filter((r) => {
    const c = value(r.creacion);
    const f = value(r.fin);
    return r.estado.toUpperCase() === 'CERRADA' && c !== null && f !== null && c >= PERIOD_START && c < PERIOD_END && f >= PERIOD_START && f < PERIOD_END;
  });
  const by = new Map<string, HistRecord[]>();
  for (const r of eligible) by.set(r.tipo, [...(by.get(r.tipo) ?? []), r]);
  const totalCost = eligible.reduce((s, r) => s + (value(r.costo) ?? 0), 0);
  return [...by.entries()]
    .map(([tipo, rows]) => {
      const cost = rows.reduce((s, r) => s + (value(r.costo) ?? 0), 0);
      return {
        tipo,
        ot: rows.length,
        downtime: rows.reduce((s, r) => s + (value(r.downtime) ?? 0), 0),
        hh: rows.reduce((s, r) => s + (value(r.hh) ?? 0), 0),
        cost,
        share: totalCost > 0 ? cost / totalCost : 0,
      };
    })
    .sort((a, b) => b.cost - a.cost);
}

export function filterOptions(recs: HistRecord[], f: Filters) {
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  return {
    areas: uniq(recs.map((r) => r.area)),
    familias: uniq(recs.filter((r) => !f.area || r.area === f.area).map((r) => r.familia)),
    equipos: uniq(recs.filter((r) => (!f.area || r.area === f.area) && (!f.familia || r.familia === f.familia)).map((r) => r.equipo)),
  };
}
