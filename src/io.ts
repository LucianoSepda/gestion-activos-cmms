import { SOURCES, identifySource, type LoadedSource, type SourceId } from './core/sources';

async function fetchCsv(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) return null;
    const text = await r.text();
    // Un servidor de desarrollo puede devolver index.html para rutas inexistentes.
    if (/^\s*<!doctype html|^\s*<html/i.test(text)) return null;
    return text;
  } catch {
    return null;
  }
}

/** «Cargar caso»: CSV originales en ./data/; si faltan, copias provisionales en ./data/vista_previa_excel/. Rutas relativas. */
export async function loadCaseFiles(): Promise<{ sources: LoadedSource[]; missing: SourceId[] }> {
  const results = await Promise.all(
    SOURCES.map(async (s) => {
      const orig = await fetchCsv(`./data/${s.file}`);
      if (orig !== null) return { id: s.id, file: s.file, kind: 'original', text: orig } as LoadedSource;
      const prev = await fetchCsv(`./data/vista_previa_excel/${s.file}`);
      if (prev !== null) return { id: s.id, file: s.file, kind: 'vista_previa', text: prev } as LoadedSource;
      return null;
    }),
  );
  const sources = results.filter((x): x is LoadedSource => x !== null);
  const have = new Set(sources.map((s) => s.id));
  return { sources, missing: SOURCES.filter((s) => !have.has(s.id)).map((s) => s.id) };
}

/** «Cargar mis CSV»: archivos locales leídos en el navegador; no se envían a ningún servidor. */
export async function readUserFiles(files: FileList | File[]): Promise<{ sources: LoadedSource[]; unknown: string[] }> {
  const sources: LoadedSource[] = [];
  const unknown: string[] = [];
  for (const f of Array.from(files)) {
    const id = identifySource(f.name);
    if (!id) {
      unknown.push(f.name);
      continue;
    }
    const text = await f.text();
    const def = SOURCES.find((s) => s.id === id)!;
    sources.push({ id, file: def.file, kind: 'usuario', text });
  }
  return { sources, unknown };
}
