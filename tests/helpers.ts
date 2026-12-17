import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SOURCES, type LoadedSource, type SourceId } from '../src/core/sources';
import type { Sources } from '../src/core/engine';

const CASE_DIR = resolve(__dirname, '../public/data/vista_previa_excel');

/** Carga los datos del caso docente (los mismos que lee «Cargar caso»). */
export function loadCase(): { sources: Sources } {
  const sources: Sources = {};
  for (const s of SOURCES) {
    const text = readFileSync(resolve(CASE_DIR, s.file), 'utf8');
    sources[s.id] = { id: s.id, file: s.file, kind: 'vista_previa', text } as LoadedSource;
  }
  return { sources };
}

export function without(sources: Sources, ...ids: SourceId[]): Sources {
  const out: Sources = { ...sources };
  ids.forEach((id) => delete out[id]);
  return out;
}

export function csvOf(header: string[], rows: string[][]): string {
  const q = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [header, ...rows].map((r) => r.map(q).join(',')).join('\n');
}
