// Concordancia con los libros Excel del grupo (valores guardados extraídos por scripts/extract_reference.py).
// Tolerancias declaradas en cada control: exacta en conteos, claves y textos; 0,000001 en horas, cortes,
// tasas y fracciones; 1 CLP en montos. Nunca se modifica un valor esperado para que una prueba pase.
import { describe, expect, it } from 'vitest';
import base from './reference/excel_base.json';
import lote from './reference/excel_lote.json';
import dec from '../src/case/decisiones_excel.json';
import explained from './reference/diferencias_explicadas.json';
import { computeEngine } from '../src/core/engine';
import { concordance, platformMap, type RefBook, type DecisionTexts } from '../src/core/validation';
import { SCHEDULE_DEFAULT } from '../src/core/caseDecisions';
import { loadCase } from './helpers';

const { sources, kind } = loadCase();
const texts: DecisionTexts = {
  activo: { equipo: dec.activo.equipo, modo: dec.activo.modo },
  rcm: Object.fromEntries([...dec.rcm.map((r) => [r.id, { ruta: r.ruta }]), ...dec.plan.map((p) => [p.id, { politica: p.politica }])].reduce((acc, [id, v]) => acc.set(id as string, { ...(acc.get(id as string) ?? {}), ...(v as object) }), new Map<string, object>())),
};

for (const [book, withLote] of [[base, false], [lote, true]] as [RefBook, boolean][]) {
  describe(`${book.etiqueta} (${book.libro}) · fuentes: ${kind}`, () => {
    const rows = concordance(book, platformMap(computeEngine(sources, withLote), SCHEDULE_DEFAULT, texts));
    it(`tiene controles extraídos`, () => expect(rows.length).toBeGreaterThan(100));
    const values = new Map(book.controles.map((c) => [c.id, c.valor]));
    for (const r of rows) {
      const ex = explained.diferencias.find((d) => d.id === r.id && d.libro === r.libro);
      it(`${r.grupo} · ${r.prueba} [${r.hoja}!${r.celda}]${ex ? ' · diferencia explicada' : ''}`, () => {
        if (r.estado === 'Coincide') return;
        if (!ex) throw new Error(`${r.estado}: Excel ${JSON.stringify(r.valor).slice(0, 120)} · plataforma ${JSON.stringify(r.calculado).slice(0, 120)} · ${r.detalle}`);
        // Diferencia documentada: debe seguir siendo SOLO un empate (mismos valores por posición).
        expect(ex.tipo).toBe('empate');
        const a = r.valor as string[];
        const b = r.calculado as string[];
        expect([...b].sort()).toEqual([...a].sort());
        const val = (m: string) => values.get(ex.valores.replace('{m}', m));
        a.forEach((m, i) => expect(val(b[i])).toBe(val(m)));
      });
    }
  });
}
