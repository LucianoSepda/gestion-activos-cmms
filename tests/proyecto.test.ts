import { describe, expect, it } from 'vitest';
import { exportProject, importProject, initialProject, caseDecisionsApply } from '../src/core/project';
import { computeEngine } from '../src/core/engine';
import { SOURCES } from '../src/core/sources';
import { platformMap } from '../src/core/validation';
import { PILOT } from '../src/core/caseDecisions';
import { loadCase } from './helpers';

const { sources } = loadCase();
const list = SOURCES.map((s) => sources[s.id]!);

describe('P07 · proyecto JSON', () => {
  it('exportar y reabrir recupera fuentes, decisiones, supuestos, filtros, programa y lote', () => {
    const p = initialProject(list);
    p.filters = { area: '', familia: 'Bomba centrífuga', equipo: '' };
    p.fmeca[0].efecto = 'Editado por el equipo';
    p.schedule[1] = { ...p.schedule[1], status: 'Programada', fecha: '2026-01-05', inicio: '08:00', fin: '12:00' };
    p.econOverrides['U-600-P-009|Cavitación'] = { rf: 0, rd: 0, s: 0.6, m: 280000, ctrat: null };
    p.lote = { applied: ['abcd1234'] };
    const json = exportProject(p, '2026-01-01T00:00:00.000Z');
    const r = importProject(json);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.project.filters).toEqual(p.filters);
    expect(r.project.fmeca[0].efecto).toBe('Editado por el equipo');
    expect(r.project.schedule[1].status).toBe('Programada');
    expect(r.project.econOverrides['U-600-P-009|Cavitación'].ctrat).toBeNull();
    expect(r.project.econOverrides['U-600-P-009|Cavitación'].rf).toBe(0);
    expect(r.project.lote.applied).toEqual(['abcd1234']);
    // Las fuentes reconstruyen exactamente los mismos cálculos
    const src = Object.fromEntries(r.project.sources.map((s) => [s.id, s]));
    expect(Object.fromEntries(platformMap(computeEngine(src, false), p.schedule))).toEqual(Object.fromEntries(platformMap(computeEngine(sources, false), p.schedule)));
  });
  it('rechaza esquemas inválidos con mensajes', () => {
    expect(importProject('{').ok).toBe(false);
    const bad = importProject(JSON.stringify({ schema: 'otro', version: 9 }));
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.length).toBeGreaterThan(1);
    const p = JSON.parse(exportProject(initialProject(list)));
    p.econOverrides = { k: { rf: '0,3', rd: 0, s: 0, m: 0, ctrat: 0 } };
    expect(importProject(JSON.stringify(p)).ok).toBe(false);
  });
  it('advierte si el proyecto es de otro caso y no aplica decisiones a otro activo', () => {
    const p = JSON.parse(exportProject(initialProject(list)));
    p.caseId = 'Otro activo';
    const r = importProject(JSON.stringify(p));
    expect(r.ok && r.warnings.length).toBeTruthy();
    expect(caseDecisionsApply(['U-999-P-001'])).toBe(false);
    expect(caseDecisionsApply([PILOT.equipo])).toBe(true);
  });
});
