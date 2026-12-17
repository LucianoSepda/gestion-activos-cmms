import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { SOURCES, type LoadedSource, type SourceId } from '../src/core/sources';
import type { Sources } from '../src/core/engine';

const ORIG = resolve(__dirname, '../public/data');
const PREVIEW = resolve(__dirname, '../public/data/vista_previa_excel');

/** Carga los CSV originales si existen; si no, las copias provisionales del Excel. */
export function loadCase(): { sources: Sources; kind: 'original' | 'vista_previa' } {
  const sources: Sources = {};
  let kind: 'original' | 'vista_previa' = 'original';
  for (const s of SOURCES) {
    const o = resolve(ORIG, s.file);
    const p = resolve(PREVIEW, s.file);
    const useOrig = existsSync(o);
    if (!useOrig) kind = 'vista_previa';
    const text = readFileSync(useOrig ? o : p, 'utf8');
    sources[s.id] = { id: s.id, file: s.file, kind: useOrig ? 'original' : 'vista_previa', text } as LoadedSource;
  }
  return { sources, kind };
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
