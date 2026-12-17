import { describe, expect, it } from 'vitest';
import { applyLote, computeEngine, computeView, fingerprint, loteEffects } from '../src/core/engine';
import { NO_FILTERS, buildCohort } from '../src/core/cohort';
import { pareto, paretoTop, jackKnife, modeStats } from '../src/core/badActors';
import { pilotIndicators } from '../src/core/pilots';
import { frequencyLevel, riskClass, scenarios } from '../src/core/criticality';
import { evaluate } from '../src/core/economics';
import { parseCsv } from '../src/core/csv';
import { typeAssets, typeFailures, typeOperation } from '../src/core/attachments';
import { loadCase, without, csvOf } from './helpers';

const { sources } = loadCase();
const base = computeEngine(sources, false);

describe('P02 · cohorte e indicadores', () => {
  it('filtros recalculan cohorte, Pareto y cortes con el mismo subconjunto', () => {
    const v = computeView(base, { ...NO_FILTERS, familia: 'Bomba centrífuga' })!;
    expect(v.cohort.closed.every((r) => r.familia === 'Bomba centrífuga')).toBe(true);
    expect(v.jk.N).toBe(v.paretos.frecuencia.total);
    expect(v.jk.D).toBeCloseTo(v.paretos.detencion.total, 9);
    const plant = computeView(base, NO_FILTERS)!;
    expect(v.cohort.avisos).toBeLessThan(plant.cohort.avisos);
  });
  it('filtro sin resultados devuelve población vacía y cortes no estimables', () => {
    const v = computeView(base, { area: 'No existe', familia: '', equipo: '' })!;
    expect(v.cohort.avisos).toBe(0);
    expect(v.jk.cutN).toBeNull();
    expect(v.jk.cutD).toBeNull();
    expect(v.paretos.frecuencia.rows).toHaveLength(0);
  });
  it('avisos distintos: dos filas del mismo aviso cuentan uno y suman horas por fila; modos incompatibles se informan', () => {
    const [a, b] = base.cohort!.closed;
    const twin = { ...b, aviso: a.aviso, modo: a.modo + ' X' };
    const c = buildCohort([a, twin]);
    expect(c.avisos).toBe(1);
    expect(c.conflicts).toHaveLength(1);
  });
  it('tendencia mensual suma la cohorte completa', () => {
    const v = computeView(base, NO_FILTERS)!;
    expect(v.trend).toHaveLength(12);
    expect(v.trend.reduce((s, t) => s + t.avisos, 0)).toBe(327);
  });
});

describe('P02 · pilotos: denominadores y eventos abiertos', () => {
  const opCsv = (rows: string[][]) => typeOperation(parseCsv(csvOf(['Equipo', 'Mes', 'Horas_requeridas', 'Horas_marcha', 'Horas_indisponibles_en_ventana'], rows), '02_Parte_operacion.csv')).items;
  const fCsv = (rows: string[][]) => typeFailures(parseCsv(csvOf(['Aviso', 'OT', 'Equipo', 'Fecha_hora_ocurrencia', 'Modo_falla', 'Estado_al_corte'], rows), '03_Fallas_confirmadas.csv')).items;
  const asset = { equipo: 'E1', modo: 'M' };
  it('marcha cero → No estimable; requeridas cero → disponibilidad No estimable', () => {
    const p = pilotIndicators(asset, opCsv([['E1', '2025-01', '0', '0', '0']]), fCsv([['1', '1', 'E1', '2025-01-02 00:00', 'M', 'Cerrado']]));
    expect(p.rate.status).toBe('no_estimable');
    expect(p.mtbf.status).toBe('no_estimable');
    expect(p.availability.status).toBe('no_estimable');
  });
  it('marcha positiva y cero eventos → tasa 0 y MTBF sin estimación finita', () => {
    const p = pilotIndicators(asset, opCsv([['E1', '2025-01', '100', '90', '5']]), fCsv([]));
    expect(p.rate.value).toBe(0);
    expect(p.mtbf.status).toBe('sin_finito');
    expect(p.availability.value).toBeCloseTo(0.95, 12);
  });
  it('cuenta eventos abiertos y excluye ocurrencias fuera de 2025', () => {
    const p = pilotIndicators(asset, opCsv([['E1', '2025-01', '100', '100', '0']]), fCsv([
      ['1', '1', 'E1', '2025-03-01 00:00', 'M', 'Sin cierre al corte'],
      ['2', '2', 'E1', '2026-01-01 00:00', 'M', 'Cerrado'],
    ]));
    expect(p.events).toBe(1);
    expect(p.openEvents).toBe(1);
    expect(p.rate.value).toBe(10);
  });
  it('fuente faltante → No estimable con motivo, sin inventar ceros', () => {
    const p = pilotIndicators(asset, null, null);
    expect(p.availability.status).toBe('no_estimable');
    expect(p.availability.reason).toMatch(/CSV 02/);
    expect(p.events).toBeNull();
  });
  it('mes con horas ausentes → suma incompleta, No estimable', () => {
    const p = pilotIndicators(asset, opCsv([['E1', '2025-01', '100', '', '0']]), fCsv([]));
    expect(p.rate.status).toBe('no_estimable');
  });
});

describe('P03 · Pareto y Jack Knife', () => {
  const v = computeView(base, NO_FILTERS)!;
  it('acumulado termina en 1 y orden descendente con desempate estable', () => {
    for (const c of ['frecuencia', 'detencion', 'costo'] as const) {
      const rows = v.paretos[c].rows;
      expect(rows[rows.length - 1].cumulative).toBe(1);
      for (let i = 1; i < rows.length; i++) expect(rows[i - 1].value).toBeGreaterThanOrEqual(rows[i].value);
    }
    const f = v.paretos.frecuencia.rows.map((r) => r.modo);
    expect(f.indexOf('Punto caliente')).toBeLessThan(f.indexOf('Pérdida de transferencia'));
  });
  it('el orden cambia con el criterio', () => {
    expect(v.paretos.frecuencia.rows[0].modo).not.toBe(v.paretos.detencion.rows[0].modo);
  });
  it('«Otros» va al final y conserva el total', () => {
    const top = paretoTop(v.paretos.costo.rows, 10);
    expect(top).toHaveLength(11);
    expect(top[10].isOthers).toBe(true);
    expect(top.reduce((s, r) => s + r.value, 0)).toBeCloseTo(v.paretos.costo.total, 6);
    expect(top[10].cumulative).toBe(1);
  });
  it('igualdad con el corte pertenece al grupo alto; detención media 0 no es representable', () => {
    const stats = modeStats(base.cohort!.closed.slice(0, 0));
    expect(jackKnife(stats).cutN).toBeNull();
    const mk = (modo: string, avisos: number, downtime: number) => ({ modo, avisos, downtime, cost: 0, meanDowntime: downtime / avisos, records: [] });
    const jk = jackKnife([mk('A', 2, 4), mk('B', 2, 0)]);
    expect(jk.cutN).toBe(2);
    expect(jk.points[0].quadrant).toBe('Agudo y crónico');
    expect(jk.notRepresentable.map((p) => p.modo)).toEqual(['B']);
  });
  it('pareto vacío no divide por cero', () => {
    expect(pareto([], 'costo')).toEqual({ rows: [], total: 0 });
  });
});

describe('P04 · criticidad', () => {
  it('escala de frecuencia y clases', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(frequencyLevel)).toEqual([1, 2, 3, 4, 4, 5, 5]);
    expect([4, 5, 9, 10, 15, 16, 25].map(riskClass)).toEqual(['Bajo', 'Medio', 'Medio', 'Alto', 'Alto', 'Crítico', 'Crítico']);
  });
  it('seguridad 5 escala aunque el riesgo no sea crítico', () => {
    const k = base.scenarios.find((s) => s.equipo === 'U-100-K-008')!;
    expect(k.clase).toBe('Alto');
    expect(k.escalate).toBe(true);
  });
  it('sin CSV 03 la frecuencia no es estimable', () => {
    const a = typeAssets(parseCsv(sources['01']!.text, '01_Maestro_activos.csv')).items;
    expect(scenarios(a, null)[0].risk).toBeNull();
  });
});

describe('P06 · economía', () => {
  it('rf = rd = 0 → H1 = H0; con Ctrat = 0 el beneficio es 0; con Ctrat > 0 es −Ctrat', () => {
    const a = evaluate(43.1, 5629807, { rf: 0, rd: 0, s: 0.6, m: 280000, ctrat: 0 });
    expect(a.H1).toBe(43.1);
    expect(a.benefit).toBeCloseTo(0, 6);
    const b = evaluate(43.1, 5629807, { rf: 0, rd: 0, s: 0.6, m: 280000, ctrat: 2400000 });
    expect(b.benefit).toBeCloseTo(-2400000, 6);
  });
  it('cero válido calcula; entrada ausente o fuera de rango no estima', () => {
    expect(evaluate(10, 100, { rf: 0, rd: 0, s: 0, m: 0, ctrat: 0 }).status).toBe('ok');
    const r = evaluate(10, 100, { rf: null, rd: 0, s: 0, m: 0, ctrat: 0 });
    expect(r.status).toBe('no_estimable');
    expect(r.problems[0]).toMatch(/Reduccion_frecuencia_fraccion/);
    expect(evaluate(10, 100, { rf: 1.2, rd: 0, s: 0, m: 0, ctrat: 0 }).status).toBe('no_estimable');
  });
});

describe('P07/P08 · fuentes faltantes y lote 07', () => {
  it('sin parte de operación no se muestra disponibilidad; el historial sigue operativo', () => {
    const e = computeEngine(without(sources, '02'), false);
    expect(e.present.has('02')).toBe(false);
    expect(e.pilots.every((p) => p.availability.status === 'no_estimable')).toBe(true);
    expect(e.cohort!.avisos).toBe(327);
  });
  it('solo historial: cohorte disponible y adjuntos vacíos', () => {
    const e = computeEngine({ '00': sources['00'] }, false);
    expect(e.cohort!.avisos).toBe(327);
    expect(e.pilots).toHaveLength(0);
    expect(e.economics).toHaveLength(0);
  });
  it('lote: efecto de cada registro', () => {
    const e = computeEngine(sources, true);
    const eff = loteEffects(e).map((x) => x.effect);
    expect(eff).toEqual(['Ingresa a la cohorte cerrada', 'Fuera de la cohorte (no correctivo o planificado)', 'Pendiente al corte', 'Descartado: duplicado exacto']);
  });
  it('reaplicar el mismo lote no cambia el estado ni los resultados', () => {
    const t = sources['07']!.text;
    const once = applyLote({ applied: [] }, t);
    const twice = applyLote(once.state, t);
    expect(once.changed).toBe(true);
    expect(twice.changed).toBe(false);
    expect(twice.state.applied).toEqual([fingerprint(t)]);
  });
  it('los indicadores de los seis pilotos permanecen iguales con el lote', () => {
    const e = computeEngine(sources, true);
    expect(e.pilots.map((p) => [p.rate.value, p.mtbf.value, p.availability.value])).toEqual(base.pilots.map((p) => [p.rate.value, p.mtbf.value, p.availability.value]));
  });
});
