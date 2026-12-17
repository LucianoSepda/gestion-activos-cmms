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

describe('Guía y evidencias · registro de uso de IA en el proyecto', () => {
  it('se precarga con las interacciones de 04_Registro_IA, sin responsable asignado', async () => {
    const { REGISTRO_IA_DEFAULT } = await import('../src/core/project');
    const p = initialProject(list);
    expect(p.registroIA.length).toBe(REGISTRO_IA_DEFAULT.length);
    expect(p.registroIA.length).toBeGreaterThanOrEqual(3);
    expect(p.registroIA.every((r) => r.responsable === '')).toBe(true);
  });
  it('lo editado se guarda en el JSON y se reabre igual', () => {
    const p = initialProject(list);
    p.registroIA[0] = { ...p.registroIA[0], responsable: 'Integrante de prueba', decision: 'Corregida y comprobada' };
    p.registroIA.push({ herramienta: 'h', objetivo: 'o', prompt: 'p', propuesta: 'pr', comprobacion: 'c', decision: 'd', evidencia: 'e', responsable: 'r' });
    const r = importProject(exportProject(p));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.project.registroIA).toEqual(p.registroIA);
  });
  it('un proyecto guardado antes (sin registro) se abre con el precargado y un aviso', () => {
    const data = JSON.parse(exportProject(initialProject(list)));
    delete data.registroIA;
    const r = importProject(JSON.stringify(data));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.project.registroIA.length).toBe(initialProject().registroIA.length);
      expect(r.warnings.join(' ')).toMatch(/registro de uso de IA/);
    }
  });
  it('un registro con campos que no son texto se rechaza', () => {
    const data = JSON.parse(exportProject(initialProject(list)));
    data.registroIA = [{ herramienta: 1 }];
    expect(importProject(JSON.stringify(data)).ok).toBe(false);
  });
});

describe('Validación · 25 controles clave del Enunciado', () => {
  it('existen en el libro Base y coinciden con el motor', async () => {
    const { CONTROLES_CLAVE, computeConcordance } = await import('../src/components/concordance');
    const p = initialProject(list);
    const { rows } = computeConcordance(p);
    const base = new Map(rows.filter((r) => r.version === 'Base').map((r) => [r.id, r]));
    expect(CONTROLES_CLAVE.length).toBe(25);
    for (const c of CONTROLES_CLAVE) {
      expect(base.get(c.id), c.id).toBeDefined();
      expect(base.get(c.id)!.estado, c.id).toBe('Coincide');
    }
  });
});
