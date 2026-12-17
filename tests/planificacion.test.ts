import { describe, expect, it } from 'vitest';
import { computeEngine } from '../src/core/engine';
import { checkSchedule, type ScheduleEntry } from '../src/core/planning';
import { SCHEDULE_DEFAULT } from '../src/core/caseDecisions';
import { loadCase } from './helpers';

const e = computeEngine(loadCase().sources, false);
const orders = e.orders!;
const cap = e.capacity!;
const set = (ot: string, patch: Partial<ScheduleEntry>) => SCHEDULE_DEFAULT.map((x) => (x.ot === ot ? { ...x, ...patch } : { ...x }));

describe('P05 · programa semanal', () => {
  it('el programa propuesto es factible: 4 OT, 25 HH, 3 diferidas y 3 retenidas', () => {
    const s = checkSchedule(orders, cap, SCHEDULE_DEFAULT);
    expect(s.feasible).toBe(true);
    expect([s.programmed, s.hhTotal, s.deferred, s.retained]).toEqual([4, 25, 3, 3]);
  });
  it('TF-01 + TF-02 en la misma ventana: exceso de dotación y HH; identifica las OT; al corregir desaparece', () => {
    const antes = checkSchedule(orders, cap, set('TF-02', { status: 'Programada', fecha: '2026-01-05', inicio: '08:00', fin: '12:00' }));
    expect(antes.feasible).toBe(false);
    expect(antes.conflicts).toHaveLength(1);
    expect(antes.conflicts[0].ots.sort()).toEqual(['TF-01', 'TF-02']);
    expect(antes.conflicts[0].tecnicos).toBe(4);
    expect(antes.conflicts[0].max).toBe(2);
    const mec = antes.daily.find((d) => d.especialidad === 'Mecánica')!;
    expect(mec.hh).toBe(16);
    expect(mec.ok).toBe(false);
    const despues = checkSchedule(orders, cap, SCHEDULE_DEFAULT);
    expect(despues.conflicts).toHaveLength(0);
  });
  it('HH diarias dentro de capacidad no bastan: la concurrencia se revisa por intervalos', () => {
    // TF-07 (1 téc.) 08–11 y TF-08 (1 téc.) 10–14 el miércoles: 3 + 4 = 7 HH > 6, y 2 técnicos a las 10–11 > 1
    const s = checkSchedule(orders, cap, set('TF-08', { status: 'Programada', fecha: '2026-01-07', inicio: '10:00', fin: '14:00' }));
    expect(s.conflicts.some((c) => c.ots.includes('TF-07') && c.ots.includes('TF-08') && c.desde === 600 && c.hasta === 660)).toBe(true);
  });
  it('OT no lista programada → preparación No cumple; fuera de ventana o plazo → No cumple', () => {
    const s = checkSchedule(orders, cap, set('TF-03', { status: 'Programada', fecha: '2026-01-06', inicio: '10:00', fin: '14:00' }));
    const tf03 = s.entries.find((x) => x.ot === 'TF-03')!;
    expect(tf03.checks.find((c) => c.name === 'Preparación')!.state).toBe('No cumple');
    const t = checkSchedule(orders, cap, set('TF-05', { fecha: '2026-01-07', inicio: '13:00', fin: '17:00' }));
    const tf05 = t.entries.find((x) => x.ot === 'TF-05')!;
    expect(tf05.checks.find((c) => c.name === 'Plazo')!.state).toBe('No cumple');
    expect(tf05.checks.find((c) => c.name === 'Turno')!.state).toBe('No cumple');
  });
  it('duración no continua o distinta → No cumple', () => {
    const s = checkSchedule(orders, cap, set('TF-01', { fin: '11:00' }));
    expect(s.entries.find((x) => x.ot === 'TF-01')!.checks.find((c) => c.name === 'Duración continua')!.state).toBe('No cumple');
  });
  it('OT no programada sin motivo queda observada', () => {
    const s = checkSchedule(orders, cap, set('TF-02', { motivo: '' }));
    expect(s.entries.find((x) => x.ot === 'TF-02')!.ok).toBe(false);
  });
});
