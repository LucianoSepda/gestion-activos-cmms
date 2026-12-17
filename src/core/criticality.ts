import type { Asset, FailureEvent, Ref } from './attachments';
import { eventsIn2025 } from './pilots';
import { value } from './values';

export type RiskClass = 'Bajo' | 'Medio' | 'Alto' | 'Crítico';

/** 0→1, 1→2, 2→3, 3–4→4, ≥5→5 */
export function frequencyLevel(events: number): number {
  if (events <= 0) return 1;
  if (events === 1) return 2;
  if (events === 2) return 3;
  if (events <= 4) return 4;
  return 5;
}

export function riskClass(risk: number): RiskClass {
  if (risk <= 4) return 'Bajo';
  if (risk <= 9) return 'Medio';
  if (risk <= 15) return 'Alto';
  return 'Crítico';
}

export interface Scenario {
  equipo: string;
  modo: string;
  abc: string;
  familia: string;
  events: number | null;
  eventRefs: Ref[];
  freq: number | null;
  seg: number | null;
  amb: number | null;
  prod: number | null;
  maxSev: number | null;
  risk: number | null;
  clase: RiskClass | null;
  escalate: boolean;
  escalateReason: string;
  issues: string[];
  assetRef: Ref;
}

const validSev = (n: number | null) => n !== null && Number.isInteger(n) && n >= 1 && n <= 5;

/** Riesgo = nivel de frecuencia × máx(seguridad, ambiente, producción). Seguridad o ambiente = 5 → escalar siempre. */
export function scenarios(assets: Asset[], failures: FailureEvent[] | null): Scenario[] {
  return assets.map((a) => {
    const issues: string[] = [];
    const seg = value(a.seg);
    const amb = value(a.amb);
    const prod = value(a.prod);
    for (const [n, v] of [['Seguridad', seg], ['Ambiente', amb], ['Producción', prod]] as const) {
      if (!validSev(v)) issues.push(`${n} ausente o fuera de 1–5`);
    }
    const evs = failures ? eventsIn2025(failures, a.equipo, a.modo) : null;
    if (!failures) issues.push('Falta CSV 03: frecuencia no estimable');
    const events = evs ? evs.length : null;
    const freq = events === null ? null : frequencyLevel(events);
    const maxSev = issues.some((i) => i.includes('1–5')) ? null : Math.max(seg!, amb!, prod!);
    const risk = freq !== null && maxSev !== null ? freq * maxSev : null;
    const escalate = seg === 5 || amb === 5;
    return {
      equipo: a.equipo,
      modo: a.modo,
      abc: a.abc,
      familia: a.familia,
      events,
      eventRefs: evs ? evs.map((e) => e.ref) : [],
      freq,
      seg,
      amb,
      prod,
      maxSev,
      risk,
      clase: risk === null ? null : riskClass(risk),
      escalate,
      escalateReason: escalate ? `${seg === 5 ? 'Seguridad' : 'Ambiente'} = 5: escalar a revisión técnica aunque la OT esté retenida o el beneficio sea negativo.` : 'Sin escalamiento automático',
      issues,
      assetRef: a.ref,
    };
  });
}
