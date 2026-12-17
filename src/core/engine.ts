import { parseCsv, type CsvTable } from './csv';
import { SOURCES, SOURCE_BY_ID, mapHeaders, type LoadedSource, type SourceId } from './sources';
import { assessQuality, typeHistory, type HistRecord, type QualityResult } from './history';
import {
  typeAssets,
  typeCapacity,
  typeFailures,
  typeOperation,
  typeTreatments,
  typeWorkOrders,
  type Asset,
  type CapacityRow,
  type FailureEvent,
  type OperationRow,
  type Treatment,
  type WorkOrder,
} from './attachments';
import { applyFilters, buildCohort, isCandidate, isClosed, monthlyTrend, typeSummary, type Cohort, type Filters, type TrendPoint, type TypeSummary } from './cohort';
import { pilotIndicators, type PilotIndicators } from './pilots';
import { jackKnife, modeStats, pareto, type JackKnife, type ModeStat, type ParetoRow, type Criterion } from './badActors';
import { scenarios, type Scenario } from './criticality';
import { assumptionsFrom, baseline, evaluate, type Assumptions, type Baseline, type EconResult } from './economics';
import { backlog, type BacklogRow } from './planning';

export type Sources = Partial<Record<SourceId, LoadedSource>>;

export interface SourceStatus {
  id: SourceId;
  file: string;
  present: boolean;
  kind: LoadedSource['kind'] | null;
  rows: number | null;
  expectedRows: number;
  missingFields: string[];
  extraFields: string[];
  parseErrors: string[];
  hadBom: boolean;
}

/** Huella simple (FNV-1a) para reconocer el mismo lote al reaplicarlo. */
export function fingerprint(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export interface LoteState {
  applied: string[]; // huellas de lotes aplicados
}

/** Aplicar el lote es idempotente: si la huella ya está aplicada, el estado no cambia. */
export function applyLote(state: LoteState, loteText: string): { state: LoteState; changed: boolean } {
  const fp = fingerprint(loteText);
  if (state.applied.includes(fp)) return { state, changed: false };
  return { state: { applied: [...state.applied, fp] }, changed: true };
}

export interface Engine {
  statuses: SourceStatus[];
  present: Set<SourceId>;
  tables: Partial<Record<SourceId, CsvTable>>;
  loteApplied: boolean;
  quality: QualityResult | null;
  cohort: Cohort | null;
  assets: Asset[] | null;
  operation: OperationRow[] | null;
  failures: FailureEvent[] | null;
  orders: WorkOrder[] | null;
  capacity: CapacityRow[] | null;
  treatments: Treatment[] | null;
  pilots: PilotIndicators[];
  scenarios: Scenario[];
  backlog: BacklogRow[];
  types: TypeSummary[];
  economics: { treatment: Treatment; base: Baseline; assumptions: Assumptions; result: EconResult }[];
  loteRecords: HistRecord[];
}

export function computeEngine(sources: Sources, loteApplied: boolean): Engine {
  const tables: Partial<Record<SourceId, CsvTable>> = {};
  const statuses: SourceStatus[] = SOURCES.map((def) => {
    const src = sources[def.id];
    if (!src) return { id: def.id, file: def.file, present: false, kind: null, rows: null, expectedRows: def.expectedRows, missingFields: [], extraFields: [], parseErrors: [], hadBom: false };
    const t = parseCsv(src.text, def.file);
    tables[def.id] = t;
    const { missing, extra } = mapHeaders(t, def);
    return { id: def.id, file: def.file, present: true, kind: src.kind, rows: t.rows.length, expectedRows: def.expectedRows, missingFields: missing, extraFields: extra, parseErrors: t.errors, hadBom: t.hadBom };
  });
  const usable = (id: SourceId) => !!tables[id] && statuses.find((s) => s.id === id)!.missingFields.length === 0;
  const present = new Set(SOURCES.filter((s) => usable(s.id)).map((s) => s.id));

  let quality: QualityResult | null = null;
  let cohort: Cohort | null = null;
  let loteRecords: HistRecord[] = [];
  const doLote = loteApplied && present.has('07') && present.has('00');
  if (present.has('00')) {
    const h = typeHistory(tables['00']!);
    let records = h.records;
    if (doLote) {
      loteRecords = typeHistory(tables['07']!).records;
      records = [...records, ...loteRecords];
    }
    quality = assessQuality(records, h.headerIssues);
    cohort = buildCohort(quality.treated);
  }
  const assets = present.has('01') ? typeAssets(tables['01']!).items : null;
  const operation = present.has('02') ? typeOperation(tables['02']!).items : null;
  const failures = present.has('03') ? typeFailures(tables['03']!).items : null;
  const orders = present.has('04') ? typeWorkOrders(tables['04']!).items : null;
  const capacity = present.has('05') ? typeCapacity(tables['05']!).items : null;
  const treatments = present.has('06') ? typeTreatments(tables['06']!).items : null;

  const pilots = assets ? assets.map((a) => pilotIndicators(a, operation, failures)) : [];
  const scen = assets ? scenarios(assets, failures) : [];
  const bl = orders ? backlog(orders, capacity) : [];
  const types = quality ? typeSummary(quality.treated) : [];
  const economics =
    treatments && cohort
      ? treatments.map((t) => {
          const base = baseline(cohort!.closed, t.equipo, t.modo);
          const assumptions = assumptionsFrom(t);
          return { treatment: t, base, assumptions, result: evaluate(base.H0, base.C0, assumptions) };
        })
      : [];

  return {
    statuses,
    present,
    tables,
    loteApplied: doLote,
    quality,
    cohort,
    assets,
    operation,
    failures,
    orders,
    capacity,
    treatments,
    pilots,
    scenarios: scen,
    backlog: bl,
    types,
    economics,
    loteRecords,
  };
}

export interface View {
  filters: Filters;
  cohort: Cohort;
  stats: ModeStat[];
  paretos: Record<Criterion, { rows: ParetoRow[]; total: number }>;
  jk: JackKnife;
  trend: TrendPoint[];
}

/** Recalcula cohorte, Pareto, Jack Knife y tendencia sobre el mismo subconjunto filtrado. */
export function computeView(engine: Engine, filters: Filters): View | null {
  if (!engine.quality) return null;
  const treated = applyFilters(engine.quality.treated, filters);
  const cohort = buildCohort(treated);
  const stats = modeStats(cohort.closed);
  return {
    filters,
    cohort,
    stats,
    paretos: { frecuencia: pareto(stats, 'frecuencia'), detencion: pareto(stats, 'detencion'), costo: pareto(stats, 'costo') },
    jk: jackKnife(stats),
    trend: monthlyTrend(cohort.closed),
  };
}

export type LoteEffect = 'Ingresa a la cohorte cerrada' | 'Fuera de la cohorte (no correctivo o planificado)' | 'Pendiente al corte' | 'Descartado: duplicado exacto' | 'Excluido: fin anterior al inicio' | 'Fuera del período';

export function loteEffects(engine: Engine): { rec: HistRecord; effect: LoteEffect; detail: string }[] {
  if (!engine.quality) return [];
  const excl = new Map(engine.quality.exclusions.map((e) => [e.rec.id, e]));
  return engine.loteRecords.map((rec) => {
    const e = excl.get(rec.id);
    if (e) return { rec, effect: e.reason === 'Duplicado exacto' ? 'Descartado: duplicado exacto' : 'Excluido: fin anterior al inicio', detail: e.detail };
    if (isCandidate(rec) && isClosed(rec)) return { rec, effect: 'Ingresa a la cohorte cerrada', detail: `Suma 1 aviso, ${rec.t['Downtime_h']} h y ${rec.t['Costo_total_CLP']} CLP.` };
    if (isCandidate(rec)) return { rec, effect: 'Pendiente al corte', detail: `Estado ${rec.estado || '—'}, sin cierre acreditado: suma 1 pendiente.` };
    if (rec.tipo.toLowerCase() !== 'correctivo' || rec.planificado.toLowerCase() !== 'no')
      return { rec, effect: 'Fuera de la cohorte (no correctivo o planificado)', detail: `${rec.tipo} / Planificado = ${rec.planificado}. Solo aparece en el resumen por tipo.` };
    return { rec, effect: 'Fuera del período', detail: 'Creación fuera de 2025 o sin aviso.' };
  });
}

export function sourceDef(id: SourceId) {
  return SOURCE_BY_ID[id];
}
