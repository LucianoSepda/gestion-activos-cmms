import { computeView, type Engine } from './engine';
import { NO_FILTERS } from './cohort';
import { PILOT, RCM_ROUTES } from './caseDecisions';
import { checkSchedule, type ScheduleEntry } from './planning';
import type { RefItem, RefValue } from '../reference/excelReference';

export type Estado = 'Coincide' | 'Difiere' | 'Pendiente';

/** Valores calculados por la plataforma con la misma población del control (sin formato). */
export function platformValues(engine: Engine, schedule: ScheduleEntry[]): Record<string, RefValue | null> {
  const v: Record<string, RefValue | null> = {};
  const q = engine.quality;
  if (q) {
    v.filas = q.received;
    v.dup = q.duplicates;
    v.inv = q.inverted;
    v.tratadas = q.treated.length;
  }
  const c = engine.cohort;
  if (c) {
    v.avisos = c.avisos;
    v.det = c.downtime.total;
    v.costo = c.cost.total;
    v.modos = c.modes;
    v.pend = c.pendingAvisos;
  }
  const plant = computeView(engine, NO_FILTERS);
  if (plant) {
    v.cutN = plant.jk.cutN;
    v.cutD = plant.jk.cutD;
    v.liderF = plant.paretos.frecuencia.rows[0]?.modo ?? null;
    v.liderD = plant.paretos.detencion.rows[0]?.modo ?? null;
    v.liderC = plant.paretos.costo.rows[0]?.modo ?? null;
  }
  const pumps = computeView(engine, { ...NO_FILTERS, familia: 'Bomba centrífuga' });
  if (pumps) {
    v.bN = pumps.jk.N;
    v.bQ = pumps.jk.Q;
    v.bD = pumps.jk.D;
    v.bcutN = pumps.jk.cutN;
    v.bcutD = pumps.jk.cutD;
  }
  const pilot = engine.pilots.find((p) => p.equipo === PILOT.equipo);
  if (pilot) {
    v.pEv = pilot.events;
    v.pEvCav = pilot.scenarioEvents;
    v.pMarcha = pilot.marcha;
    v.pMtbf = pilot.mtbf.value;
    v.pTasa = pilot.rate.value;
    v.pDisp = pilot.availability.value;
  }
  const sc = engine.scenarios.find((s) => s.equipo === PILOT.equipo && s.modo === PILOT.modo);
  if (sc) {
    v.pRiesgo = sc.risk;
    v.pClase = sc.clase;
  }
  const b = (esp: string) => engine.backlog.find((r) => r.especialidad === esp);
  const m = b('Mecánica');
  const e = b('Eléctrica');
  const i = b('Instrumentación');
  if (m) Object.assign(v, { capM: m.capacidadSemana, pendM: m.hhPendientes, listM: m.hhListas, blM: m.backlogListo });
  if (e) Object.assign(v, { capE: e.capacidadSemana, pendE: e.hhPendientes, listE: e.hhListas });
  if (i) Object.assign(v, { capI: i.capacidadSemana, pendI: i.hhPendientes, listI: i.hhListas });
  if (engine.orders && engine.capacity) {
    const s = checkSchedule(engine.orders, engine.capacity, schedule);
    v.progN = s.programmed;
    v.progOts = s.entries.filter((x) => x.status === 'Programada').map((x) => x.ot).join(', ');
    v.progHH = s.hhTotal;
    v.dif = s.deferred;
    v.ret = s.retained;
  }
  const ec = engine.economics.find((x) => x.treatment.equipo === PILOT.equipo && x.treatment.modo === PILOT.modo);
  if (ec) {
    v.pAvCav = ec.base.avisos;
    v.H0 = ec.base.H0;
    v.C0 = ec.base.C0;
    v.H1 = ec.result.H1;
    v.benef = ec.result.benefit;
  }
  v.rcm1 = RCM_ROUTES.find((r) => r.id === 'M-01')?.salida ?? null;
  v.rcm2 = RCM_ROUTES.find((r) => r.id === 'M-02')?.salida ?? null;
  const prev = engine.types.find((t) => t.tipo === 'Preventivo');
  if (prev) v.prevCost = prev.cost;
  return v;
}

export interface ConcordanceRow extends RefItem {
  calculado: RefValue | null;
  diferencia: number | null;
  estado: Estado;
  evidencia: string;
  fuente: string;
}

export function compare(item: RefItem, calc: RefValue | null | undefined, fuente: string): ConcordanceRow {
  if (calc === null || calc === undefined) {
    return { ...item, calculado: null, diferencia: null, estado: 'Pendiente', evidencia: 'Sin fuente o sin cálculo disponible en esta versión.', fuente };
  }
  if (typeof item.excel === 'number' && typeof calc === 'number') {
    const d = calc - item.excel;
    const okv = item.tolerancia === 0 ? calc === item.excel : Math.abs(d) <= item.tolerancia;
    return { ...item, calculado: calc, diferencia: d, estado: okv ? 'Coincide' : 'Difiere', evidencia: `Cálculo del motor sin formato; ${item.tolerancia === 0 ? 'igualdad exacta' : `|dif| ≤ ${item.tolerancia}`}.`, fuente };
  }
  const okv = String(calc) === String(item.excel);
  return { ...item, calculado: calc, diferencia: null, estado: okv ? 'Coincide' : 'Difiere', evidencia: 'Comparación exacta de texto o claves.', fuente };
}
