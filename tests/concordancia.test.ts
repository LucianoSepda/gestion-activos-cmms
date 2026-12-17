// P08 · Concordancia con el libro de referencia. Los valores esperados vienen de
// src/reference/excelReference.ts y se comparan antes de formatear.
import { describe, expect, it } from 'vitest';
import { computeEngine } from '../src/core/engine';
import { SCHEDULE_DEFAULT } from '../src/core/caseDecisions';
import { compare, platformValues } from '../src/core/validation';
import { REFERENCE } from '../src/reference/excelReference';
import { loadCase } from './helpers';

const { sources, kind } = loadCase();
const base = computeEngine(sources, false);
const lote = computeEngine(sources, true);
const vBase = platformValues(base, SCHEDULE_DEFAULT);
const vLote = platformValues(lote, SCHEDULE_DEFAULT);

describe(`Concordancia con Excel (fuentes: ${kind})`, () => {
  for (const item of REFERENCE) {
    const v = item.version === 'Base' ? vBase : vLote;
    it(`${item.version} · ${item.prueba}`, () => {
      const row = compare(item, v[item.id], kind);
      if (row.estado !== 'Coincide') {
        throw new Error(`${item.prueba}: Excel ${item.excel} vs plataforma ${row.calculado} (dif ${row.diferencia})`);
      }
      expect(row.estado).toBe('Coincide');
    });
  }
});
