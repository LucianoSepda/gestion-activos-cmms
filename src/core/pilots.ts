import type { Asset, FailureEvent, OperationRow, Ref } from './attachments';
import { PERIOD_END, PERIOD_START } from './cohort';
import { value } from './values';

export interface Estimate {
  status: 'ok' | 'no_estimable' | 'sin_finito';
  value: number | null;
  unit: string;
  formula: string;
  numerator: number | null;
  denominator: number | null;
  reason?: string;
}

export interface PilotIndicators {
  equipo: string;
  modoEscenario: string;
  months: number;
  req: number | null;
  marcha: number | null;
  indisp: number | null;
  events: number | null;
  scenarioEvents: number | null;
  openEvents: number | null;
  rate: Estimate;
  mtbf: Estimate;
  availability: Estimate;
  operationRefs: Ref[];
  eventRefs: Ref[];
  notes: string[];
}

const inPeriod = (ms: number | null) => ms !== null && ms >= PERIOD_START && ms < PERIOD_END;

export function eventsIn2025(failures: FailureEvent[], equipo: string, modo?: string) {
  return failures.filter((f) => f.equipo === equipo && (modo === undefined || f.modo === modo) && inPeriod(value(f.ocurrencia)));
}

/**
 * Tasa = 1.000 × eventos / horas de marcha; MTBF = marcha / eventos; Disponibilidad = 1 − indisponibles / requeridas.
 * operation o failures en null = fuente ausente (no se sustituye por cero).
 */
export function pilotIndicators(asset: Pick<Asset, 'equipo' | 'modo'>, operation: OperationRow[] | null, failures: FailureEvent[] | null): PilotIndicators {
  const notes: string[] = [];
  let req: number | null = null;
  let marcha: number | null = null;
  let indisp: number | null = null;
  let months = 0;
  let opRefs: Ref[] = [];
  let opComplete = false;
  if (operation) {
    const rows = operation.filter((o) => o.equipo === asset.equipo && value(o.mes)?.startsWith('2025-'));
    opRefs = rows.map((r) => r.ref);
    months = new Set(rows.map((r) => value(r.mes))).size;
    const bad = rows.filter((r) => r.req.status !== 'ok' || r.marcha.status !== 'ok' || r.indisp.status !== 'ok');
    if (rows.length === 0) notes.push('Sin filas de 2025 en el parte de operación.');
    else if (bad.length) notes.push(`${bad.length} mes(es) con horas ausentes o inválidas: suma incompleta.`);
    else {
      opComplete = true;
      req = rows.reduce((s, r) => s + value(r.req)!, 0);
      marcha = rows.reduce((s, r) => s + value(r.marcha)!, 0);
      indisp = rows.reduce((s, r) => s + value(r.indisp)!, 0);
      if (months < 12) notes.push(`Parte con ${months} de 12 meses: período incompleto.`);
    }
  }
  let events: number | null = null;
  let scenarioEvents: number | null = null;
  let openEvents: number | null = null;
  let evRefs: Ref[] = [];
  if (failures) {
    const evs = eventsIn2025(failures, asset.equipo);
    events = evs.length;
    evRefs = evs.map((e) => e.ref);
    scenarioEvents = evs.filter((e) => e.modo === asset.modo).length;
    openEvents = evs.filter((e) => !/^cerrad/i.test(e.estado)).length;
  }

  const rateF = '1.000 × eventos confirmados 2025 (CSV 03) / horas de marcha 2025 (CSV 02)';
  const mtbfF = 'Horas de marcha 2025 / eventos confirmados 2025';
  const availF = '1 − horas indisponibles en ventana / horas requeridas (CSV 02, 2025)';

  let rate: Estimate;
  let mtbf: Estimate;
  if (!operation) {
    rate = { status: 'no_estimable', value: null, unit: 'fallas/1.000 h', formula: rateF, numerator: events, denominator: null, reason: 'Falta el parte de operación (CSV 02).' };
  } else if (!opComplete || marcha === null) {
    rate = { status: 'no_estimable', value: null, unit: 'fallas/1.000 h', formula: rateF, numerator: events, denominator: null, reason: 'Horas de marcha ausentes o incompletas.' };
  } else if (!failures) {
    rate = { status: 'no_estimable', value: null, unit: 'fallas/1.000 h', formula: rateF, numerator: null, denominator: marcha, reason: 'Falta el registro de fallas confirmadas (CSV 03).' };
  } else if (marcha <= 0) {
    rate = { status: 'no_estimable', value: null, unit: 'fallas/1.000 h', formula: rateF, numerator: events, denominator: marcha, reason: 'Horas de marcha igual a cero.' };
  } else {
    rate = { status: 'ok', value: (1000 * events!) / marcha, unit: 'fallas/1.000 h', formula: rateF, numerator: events, denominator: marcha };
  }
  if (rate.status === 'no_estimable') {
    mtbf = { status: 'no_estimable', value: null, unit: 'h', formula: mtbfF, numerator: marcha, denominator: events, reason: rate.reason };
  } else if (events === 0) {
    mtbf = { status: 'sin_finito', value: null, unit: 'h', formula: mtbfF, numerator: marcha, denominator: 0, reason: 'Cero eventos con marcha positiva: el MTBF no tiene estimación finita con esta muestra.' };
  } else {
    mtbf = { status: 'ok', value: marcha! / events!, unit: 'h', formula: mtbfF, numerator: marcha, denominator: events };
  }
  let availability: Estimate;
  if (!operation) availability = { status: 'no_estimable', value: null, unit: 'fracción', formula: availF, numerator: null, denominator: null, reason: 'Falta el parte de operación (CSV 02).' };
  else if (!opComplete || req === null) availability = { status: 'no_estimable', value: null, unit: 'fracción', formula: availF, numerator: indisp, denominator: req, reason: 'Horas requeridas o indisponibles ausentes.' };
  else if (req <= 0) availability = { status: 'no_estimable', value: null, unit: 'fracción', formula: availF, numerator: indisp, denominator: req, reason: 'Horas requeridas igual a cero.' };
  else availability = { status: 'ok', value: 1 - indisp! / req, unit: 'fracción', formula: availF, numerator: indisp, denominator: req };

  return { equipo: asset.equipo, modoEscenario: asset.modo, months, req, marcha, indisp, events, scenarioEvents, openEvents, rate, mtbf, availability, operationRefs: opRefs, eventRefs: evRefs, notes };
}
