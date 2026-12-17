// Concordancia plataforma ↔ libros Excel del grupo.
// Los valores esperados viven en tests/reference/*.json (generados por scripts/extract_reference.py);
// aquí solo se calculan los valores de la plataforma desde los CSV y se comparan antes de formatear.
import { computeView, type Engine } from './engine';
import { NO_FILTERS } from './cohort';
import { checkSchedule, type ScheduleEntry } from './planning';
import { evaluate } from './economics';
import { value } from './values';
import { NO_MODE } from './badActors';
import { conformidad } from './rcm';

export type RefKind = 'numero' | 'texto' | 'lista' | 'claves';
export type RefValue = number | string | string[];

export interface RefItem {
  id: string;
  grupo: string;
  prueba: string;
  libro: string;
  etiqueta: string;
  version: string;
  hoja: string;
  celda: string;
  unidad: string;
  poblacion: string;
  tipo: RefKind;
  valor: RefValue;
  /** 0 = igualdad exacta; 0,000001 en horas, cortes y tasas; 1 en CLP. */
  tolerancia: number;
}

export interface RefBook {
  libro: string;
  etiqueta: string;
  version: string;
  sha256: string;
  controles: RefItem[];
}

export type Estado = 'Coincide' | 'Difiere' | 'Pendiente';

/**
 * Respuestas que el grupo registró en Decision_RCM (se importan del Excel y se inyectan para no
 * acoplar el núcleo al caso). La plataforma solo usa las respuestas Sí/No: rama, códigos y salida
 * los fija el recorrido de Diagrama_RCM_II.pdf (core/rcm.ts).
 */
export interface DecisionTexts {
  rcm: Record<string, { hseo: string; consecuencia: string; ruta: string; politica: string }>;
  activo: { equipo: string; modo: string };
}

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Valores calculados por la plataforma, con las mismas claves que los controles del Excel. */
export function platformMap(engine: Engine, schedule: ScheduleEntry[], dec?: DecisionTexts): Map<string, RefValue | null> {
  const m = new Map<string, RefValue | null>();
  const set = (k: string, v: RefValue | null | undefined) => m.set(k, v === undefined ? null : v);
  const q = engine.quality;
  const c = engine.cohort;
  if (q && c) {
    const nonDup = q.records.filter((r) => !q.exclusions.some((e) => e.rec === r && e.reason === 'Duplicado exacto'));
    set('cal.recibidas', q.received);
    set('cal.tratadas', q.treated.length);
    set('cal.ot_unicas', new Set(q.treated.map((r) => r.ot).filter(Boolean)).size);
    set('cal.avisos_unicos', new Set(q.treated.map((r) => r.aviso).filter(Boolean)).size);
    set('cal.duplicados', q.duplicates);
    set('cal.fin_invertido', q.inverted);
    set('cal.det_mayor_original', nonDup.filter((r) => (value(r.downtime) ?? -Infinity) > (value(r.duracion) ?? Infinity)).length);
    set('cal.det_mayor_tratado', q.counts['Detención mayor que duración de OT'] ?? 0);
    set('cal.correctivo_sin_dato', q.counts['Correctivo sin aviso o modo'] ?? 0);
    set('cal.fin_igual', q.counts['Inicio y fin iguales'] ?? 0);
    set('cal.fin_vacio', q.counts['Sin fecha de fin'] ?? 0);
    for (const p of ['coh', 'tab']) {
      set(`${p}.avisos`, c.avisos);
      set(`${p}.detencion`, c.downtime.total);
      set(`${p}.costo`, c.cost.total);
    }
    set('coh.pendientes', c.pendingAvisos);
    set('coh.candidatas', c.candidates.length);
    set('coh.dn', c.avisos ? c.downtime.total / c.avisos : null);
    set('coh.costo_aviso', c.avisos ? c.cost.total / c.avisos : null);
    set('claves.cohorte', [...new Set(c.closed.map((r) => r.aviso))].sort());
    set('claves.cohorte_ot', [...new Set(c.closed.map((r) => r.ot))].sort());
    set('claves.exclusiones', q.exclusions.filter((e) => e.reason === 'Fin anterior al inicio').map((e) => e.rec.ot).sort());
    set('claves.pendientes', [...new Set(c.pending.map((r) => r.aviso))].sort());
    set('mezcla.ot', engine.types.reduce((s, t) => s + t.ot, 0));
  }
  const plant = computeView(engine, NO_FILTERS);
  if (plant) {
    for (const t of plant.trend) {
      set(`mes:${t.month}.avisos`, t.avisos);
      set(`mes:${t.month}.detencion`, t.downtime);
      set(`mes:${t.month}.costo`, t.cost);
    }
    putActors(set, 'ma', 'modo', plant);
  }
  const pumps = computeView(engine, { ...NO_FILTERS, familia: 'Bomba centrífuga' });
  if (pumps) {
    putActors(set, 'bo', 'bomba', pumps);
    const by = new Map<string, typeof pumps.cohort.closed>();
    for (const r of pumps.cohort.closed) {
      const k = `${r.modo || NO_MODE}|${r.equipo}`;
      by.set(k, [...(by.get(k) ?? []), r]);
    }
    by.forEach((rs, k) => {
      set(`meq:${k}.avisos`, new Set(rs.map((r) => r.aviso)).size);
      set(`meq:${k}.detencion`, rs.reduce((s, r) => s + (value(r.downtime) ?? 0), 0));
      set(`meq:${k}.costo`, rs.reduce((s, r) => s + (value(r.costo) ?? 0), 0));
    });
  }
  for (const p of engine.pilots) {
    const k = `piloto:${p.equipo}`;
    set(`${k}.req`, p.req);
    set(`${k}.marcha`, p.marcha);
    set(`${k}.indisp`, p.indisp);
    set(`${k}.eventos`, p.events);
    set(`${k}.tasa`, p.rate.value);
    set(`${k}.mtbf`, p.mtbf.value);
    set(`${k}.disp`, p.availability.value);
  }
  for (const t of engine.types) {
    set(`tipo:${t.tipo}.ot`, t.ot);
    set(`tipo:${t.tipo}.hh`, t.hh);
    set(`tipo:${t.tipo}.costo`, t.cost);
    set(`tipo:${t.tipo}.fraccion`, t.share);
  }
  for (const s of engine.scenarios) {
    const k = `esc:${s.equipo}`;
    set(`${k}.abc`, s.abc);
    set(`${k}.frecuencia`, s.freq);
    set(`${k}.seguridad`, s.seg);
    set(`${k}.ambiente`, s.amb);
    set(`${k}.produccion`, s.prod);
    set(`${k}.riesgo`, s.risk);
    set(`${k}.escalamiento`, s.escalate ? 'Escalar a revisión técnica' : 'Sin escalamiento automático');
    set(`${k}.eventos`, s.events);
    set(`${k}.clase`, s.clase);
  }
  for (const b of engine.backlog) {
    const k = `bl:${b.especialidad}`;
    set(`${k}.pendientes`, b.hhPendientes);
    set(`${k}.listas`, b.hhListas);
    set(`${k}.capacidad`, b.capacidadSemana);
    set(`${k}.total`, b.backlogTotal);
    set(`${k}.listo`, b.backlogListo);
  }
  if (engine.orders && engine.capacity) {
    const chk = checkSchedule(engine.orders, engine.capacity, schedule);
    for (const e of schedule) {
      set(`ot:${e.ot}.estado`, e.status);
      if (e.status === 'Programada') {
        set(`ot:${e.ot}.fecha`, e.fecha);
        set(`ot:${e.ot}.inicio`, e.inicio);
        set(`ot:${e.ot}.fin`, e.fin);
        set(`ot:${e.ot}.hh`, chk.entries.find((x) => x.ot === e.ot)?.hh ?? null);
      }
      const ent = chk.entries.find((x) => x.ot === e.ot);
      if (ent && e.status === 'Programada') set(`cot:${e.ot}.resultado`, ent.ok ? 'Cumple' : 'No cumple');
    }
  }
  for (const ec of engine.economics) {
    const k = `eco:${ec.treatment.equipo}|${ec.treatment.modo}`;
    const r = ec.result;
    const a = ec.assumptions;
    Object.entries({ H0: r.H0, C0: r.C0, rf: a.rf, rd: a.rd, s: a.s, m: a.m, ctrat: a.ctrat, H1: r.H1, L0: r.L0, L1: r.L1, beneficio: r.benefit }).forEach(([f, v]) => set(`${k}.${f}`, v));
    const b0 = evaluate(r.H0, r.C0, { ...a, rf: 0, rd: 0, ctrat: 0 });
    const b1 = evaluate(r.H0, r.C0, { ...a, rf: 0, rd: 0 });
    set(`${k}.borde0.H1`, b0.H1);
    set(`${k}.borde0.beneficio`, b0.benefit);
    set(`${k}.borde1.H1`, b1.H1);
    set(`${k}.borde1.beneficio`, b1.benefit);
    if (dec && ec.treatment.equipo === dec.activo.equipo && ec.treatment.modo === dec.activo.modo) {
      set('seg.linea_base', r.H0);
      set('seg.meta', r.H1);
    }
  }
  if (dec) {
    for (const [id, t] of Object.entries(dec.rcm)) {
      const c = conformidad(t);
      set(`rcm:${id}.rama`, c.recorrido.rama);
      set(`rcm:${id}.ruta`, c.rutaDiagrama);
      set(`rcm:${id}.politica`, c.politicaDiagrama);
    }
  }
  if (engine.loteApplied && q && c) {
    const ex = new Map(q.exclusions.map((e) => [e.rec, e.reason]));
    const treated = new Set(q.treated);
    const closed = new Set(c.closed);
    const pend = new Set(c.pending);
    engine.loteRecords.forEach((rec, i) => {
      const k = `lote:fila${i + 1}`;
      const fin = value(rec.fin);
      const cre = value(rec.creacion);
      const mezcla = treated.has(rec) && rec.estado.toUpperCase() === 'CERRADA' && cre !== null && fin !== null && cre >= Date.UTC(2025, 0, 1) && cre < Date.UTC(2026, 0, 1) && fin >= Date.UTC(2025, 0, 1) && fin < Date.UTC(2026, 0, 1);
      set(`${k}.duplicado`, ex.get(rec) === 'Duplicado exacto' ? 1 : 0);
      set(`${k}.aceptada`, treated.has(rec) ? 1 : 0);
      set(`${k}.en_cohorte`, closed.has(rec) ? 1 : 0);
      set(`${k}.en_mezcla`, mezcla ? 1 : 0);
      set(`${k}.pendiente`, pend.has(rec) ? 1 : 0);
    });
  }
  return m;
}

function putActors(set: (k: string, v: RefValue | null) => void, p: string, modePrefix: string, v: NonNullable<ReturnType<typeof computeView>>) {
  set(`${p}.cutN`, v.jk.cutN);
  set(`${p}.cutD`, v.jk.cutD);
  set(`${p}.N`, v.jk.N);
  set(`${p}.Q`, v.jk.Q);
  set(`${p}.D`, v.jk.D);
  set(`${p}.lider.frecuencia`, v.paretos.frecuencia.rows[0]?.modo ?? null);
  set(`${p}.lider.detencion`, v.paretos.detencion.rows[0]?.modo ?? null);
  set(`${p}.lider.costo`, v.paretos.costo.rows[0]?.modo ?? null);
  set(`${p}.orden.frecuencia`, v.paretos.frecuencia.rows.map((r) => r.modo));
  set(`${p}.orden.detencion`, v.paretos.detencion.rows.map((r) => r.modo));
  set(`${p}.orden.costo`, v.paretos.costo.rows.map((r) => r.modo));
  for (const pt of v.jk.points) {
    set(`${modePrefix}:${pt.modo}.avisos`, pt.avisos);
    set(`${modePrefix}:${pt.modo}.detencion`, pt.downtime);
    set(`${modePrefix}:${pt.modo}.costo`, pt.cost);
    set(`${modePrefix}:${pt.modo}.cuadrante`, pt.quadrant);
  }
}

export interface ConcordanceRow extends RefItem {
  calculado: RefValue | null;
  diferencia: number | null;
  estado: Estado;
  detalle: string;
}

/** Compara un control del Excel con el valor de la plataforma, sin formatear. */
export function compare(item: RefItem, calc: RefValue | null | undefined): ConcordanceRow {
  if (calc === null || calc === undefined) return { ...item, calculado: null, diferencia: null, estado: 'Pendiente', detalle: 'La plataforma no calcula este valor con las fuentes cargadas.' };
  if (item.tipo === 'numero') {
    if (typeof calc !== 'number' || typeof item.valor !== 'number') return { ...item, calculado: calc, diferencia: null, estado: 'Difiere', detalle: 'Tipos distintos.' };
    const d = calc - item.valor;
    const ok = item.tolerancia === 0 ? calc === item.valor || Math.abs(d) < 1e-9 * Math.max(1, Math.abs(item.valor)) : Math.abs(d) <= item.tolerancia;
    return { ...item, calculado: calc, diferencia: d, estado: ok ? 'Coincide' : 'Difiere', detalle: item.tolerancia === 0 ? 'Igualdad exacta (se ignora solo el error de representación binaria).' : `|dif| ≤ ${item.tolerancia}` };
  }
  if (item.tipo === 'texto') {
    const ok = String(calc).trim() === String(item.valor).trim();
    return { ...item, calculado: calc, diferencia: null, estado: ok ? 'Coincide' : 'Difiere', detalle: 'Texto exacto.' };
  }
  const a = Array.isArray(item.valor) ? item.valor.map(String) : [];
  const b = Array.isArray(calc) ? calc.map(String) : [];
  if (item.tipo === 'lista') {
    const i = a.findIndex((x, k) => x !== b[k]);
    const ok = a.length === b.length && i === -1;
    return { ...item, calculado: b, diferencia: null, estado: ok ? 'Coincide' : 'Difiere', detalle: ok ? `${a.length} elementos en el mismo orden.` : `Primera diferencia en la posición ${i + 1}: Excel «${a[i] ?? '—'}», plataforma «${b[i] ?? '—'}».` };
  }
  const sa = new Set(a);
  const sb = new Set(b);
  const faltan = a.filter((x) => !sb.has(x));
  const sobran = b.filter((x) => !sa.has(x));
  const ok = !faltan.length && !sobran.length;
  return {
    ...item,
    calculado: b,
    diferencia: null,
    estado: ok ? 'Coincide' : 'Difiere',
    detalle: ok ? `${a.length} claves idénticas.` : `Faltan en la plataforma: ${faltan.slice(0, 5).join(', ') || '—'}${faltan.length > 5 ? '…' : ''}; sobran: ${sobran.slice(0, 5).join(', ') || '—'}${sobran.length > 5 ? '…' : ''}.`,
  };
}

export function concordance(book: RefBook, values: Map<string, RefValue | null>): ConcordanceRow[] {
  return book.controles.map((it) => compare(it, values.get(it.id)));
}

export { ymd };
