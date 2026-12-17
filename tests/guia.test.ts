// Controles de la guía (P08) y del enunciado del trabajo. Valores escritos aquí solo como
// referencia de prueba; ninguna vista los usa. Tolerancias: exacta en conteos y costos enteros,
// 0,000001 en horas, cortes, tasas y fracciones.
import { describe, expect, it } from 'vitest';
import { computeEngine, computeView } from '../src/core/engine';
import { NO_FILTERS } from '../src/core/cohort';
import { checkSchedule } from '../src/core/planning';
import { evaluate } from '../src/core/economics';
import { SCHEDULE_DEFAULT } from '../src/core/caseDecisions';
import { loadCase } from './helpers';

const T = 0.000001;
const { sources } = loadCase();
const base = computeEngine(sources, false);
const lote = computeEngine(sources, true);
const near = (a: number | null | undefined, b: number) => expect(Math.abs((a ?? NaN) - b)).toBeLessThanOrEqual(T);

describe('Guía P08 · tabla de controles', () => {
  const rows: [string, (e: typeof base) => number | null | undefined, number, number, boolean][] = [
    ['Filas recibidas', (e) => e.quality?.received, 1587, 1591, true],
    ['Duplicados exactos', (e) => e.quality?.duplicates, 0, 1, true],
    ['Exclusiones cronológicas', (e) => e.quality?.inverted, 106, 106, true],
    ['Filas tratadas', (e) => e.quality?.treated.length, 1481, 1484, true],
    ['Avisos cerrados', (e) => e.cohort?.avisos, 327, 328, true],
    ['Detención (h)', (e) => e.cohort?.downtime.total, 2580.5, 2586.5, false],
    ['Costo directo (CLP)', (e) => e.cohort?.cost.total, 511950484, 513150484, true],
    ['Modos', (e) => e.cohort?.modes, 42, 42, true],
    ['Pendientes', (e) => e.cohort?.pendingAvisos, 55, 56, true],
  ];
  for (const [name, f, vb, vl, exact] of rows) {
    it(`${name}: base ${vb}, base + lote ${vl}`, () => {
      if (exact) {
        expect(f(base)).toBe(vb);
        expect(f(lote)).toBe(vl);
      } else {
        near(f(base), vb);
        near(f(lote), vl);
      }
    });
  }
});

describe('Enunciado · planta, bombas y pilotos', () => {
  const plant = computeView(base, NO_FILTERS)!;
  const pumps = computeView(base, { ...NO_FILTERS, familia: 'Bomba centrífuga' })!;
  it('planta: líderes y cortes 327/42 y 2.580,5/327', () => {
    expect(plant.paretos.frecuencia.rows[0].modo).toBe('Temperatura rodamiento alta');
    expect(plant.paretos.costo.rows[0].modo).toBe('Temperatura rodamiento alta');
    expect(plant.paretos.detencion.rows[0].modo).toBe('Vibración alta');
    near(plant.jk.cutN, 327 / 42);
    near(plant.jk.cutD, 2580.5 / 327);
  });
  it('bombas: 134 avisos, 5 modos, 947,4 h; cortes 26,8 y 947,4/134', () => {
    expect([pumps.jk.N, pumps.jk.Q]).toEqual([134, 5]);
    near(pumps.jk.D, 947.4);
    near(pumps.jk.cutN, 26.8);
    near(pumps.jk.cutD, 947.4 / 134);
  });
  it('U-600-P-009: 13 eventos, 6 de cavitación, 5 avisos cerrados de cavitación, marcha, MTBF, tasa, disponibilidad, riesgo 20 crítico', () => {
    const p = base.pilots.find((x) => x.equipo === 'U-600-P-009')!;
    expect(p.events).toBe(13);
    expect(p.scenarioEvents).toBe(6);
    near(p.marcha, 5505.5);
    near(p.mtbf.value, 423.5);
    near(p.rate.value, 2.3612750885);
    near(p.availability.value, 0.9690924658);
    const s = base.scenarios.find((x) => x.equipo === 'U-600-P-009')!;
    expect([s.risk, s.clase]).toEqual([20, 'Crítico']);
    expect(base.economics.find((e) => e.treatment.equipo === 'U-600-P-009')!.base.avisos).toBe(5);
  });
  it('programa: capacidad/pendientes/listas 60/44/26, 30/7/7, 30/11/7; 4 OT y 25 HH; 3 diferidas y 3 retenidas', () => {
    expect(base.backlog.map((b) => [b.especialidad, b.capacidadSemana, b.hhPendientes, b.hhListas])).toEqual([
      ['Mecánica', 60, 44, 26],
      ['Eléctrica', 30, 7, 7],
      ['Instrumentación', 30, 11, 7],
    ]);
    const s = checkSchedule(base.orders!, base.capacity!, SCHEDULE_DEFAULT);
    expect(s.entries.filter((e) => e.status === 'Programada').map((e) => e.ot)).toEqual(['TF-01', 'TF-05', 'TF-07', 'TF-10']);
    expect([s.programmed, s.hhTotal, s.deferred, s.retained]).toEqual([4, 25, 3, 3]);
  });
  it('cavitación del piloto: H0 43,1, C0 5.629.807, H1 25,6445, beneficio 2.221.466,10; con rf = rd = 0, H1 = H0 y beneficio = −Ctrat', () => {
    const e = base.economics.find((x) => x.treatment.equipo === 'U-600-P-009' && x.treatment.modo === 'Cavitación')!;
    near(e.base.H0, 43.1);
    expect(e.base.C0).toBe(5629807);
    expect(e.assumptions).toEqual({ rf: 0.3, rd: 0.15, s: 0.6, m: 280000, ctrat: 2400000 });
    near(e.result.H1, 25.6445);
    expect(Math.abs(e.result.benefit! - 2221466.1)).toBeLessThanOrEqual(T);
    const z = evaluate(e.base.H0, e.base.C0, { ...e.assumptions, rf: 0, rd: 0 });
    expect(z.H1).toBe(e.base.H0);
    expect(Math.abs(z.benefit! + 2400000)).toBeLessThanOrEqual(T);
  });
  it('lote: los indicadores de los seis pilotos permanecen iguales', () => {
    expect(lote.pilots.map((p) => [p.rate.value, p.mtbf.value, p.availability.value])).toEqual(base.pilots.map((p) => [p.rate.value, p.mtbf.value, p.availability.value]));
  });
});
