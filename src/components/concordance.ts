// Concordancia plataforma ↔ libros Excel del grupo, compartida por Validación y Resumen.
// Referencia de comparación: valores guardados de los libros del grupo (scripts/extract_reference.py).
import { computeEngine, type Engine, type Sources } from '../core/engine';
import { concordance, platformMap, type ConcordanceRow, type DecisionTexts, type RefBook } from '../core/validation';
import { PILOT, RCM_ROUTES } from '../core/caseDecisions';
import type { ProjectState } from '../core/project';
import excelBase from '../../tests/reference/excel_base.json';
import excelLote from '../../tests/reference/excel_lote.json';
import explicadas from '../../tests/reference/diferencias_explicadas.json';

export const BOOKS: { book: RefBook; lote: boolean }[] = [
  { book: excelBase as RefBook, lote: false },
  { book: excelLote as RefBook, lote: true },
];

export const decisionTexts: DecisionTexts = {
  activo: { equipo: PILOT.equipo, modo: PILOT.modo },
  rcm: Object.fromEntries(RCM_ROUTES.map((r) => [r.id, { hseo: r.hseo, consecuencia: r.consecuencia, ruta: r.ruta, politica: r.politica }])),
};

export type Explicada = (typeof explicadas.diferencias)[number];
export type ConcRow = ConcordanceRow & { key: string; explicada?: Explicada };

/** Recalcula ambos libros (Base y Base + lote 07) con el motor y los compara control por control. */
export function computeConcordance(project: Pick<ProjectState, 'sources' | 'schedule'>): { rows: ConcRow[]; engines: Record<string, Engine> } {
  const srcMap: Sources = Object.fromEntries(project.sources.map((s) => [s.id, s]));
  const engines: Record<string, Engine> = {};
  const rows: ConcRow[] = [];
  for (const { book, lote } of BOOKS) {
    const e = computeEngine(srcMap, lote);
    engines[book.version] = e;
    concordance(book, platformMap(e, project.schedule, decisionTexts)).forEach((r, i) =>
      rows.push({ ...r, key: `${book.version}-${r.id}-${i}`, explicada: explicadas.diferencias.find((d) => d.id === r.id && d.libro === r.libro) }),
    );
  }
  return { rows, engines };
}

/** Los 25 controles clave del Enunciado (misma selección que la tabla docente). */
export const CONTROLES_CLAVE: { id: string; control: string }[] = [
  { id: 'cal.recibidas', control: 'Filas recibidas' },
  { id: 'cal.duplicados', control: 'Duplicados exactos' },
  { id: 'cal.fin_invertido', control: 'Exclusiones (fin anterior al inicio)' },
  { id: 'cal.tratadas', control: 'Filas tratadas (registros aceptados)' },
  { id: 'coh.avisos', control: 'Avisos de la cohorte' },
  { id: 'coh.detencion', control: 'Detención de la cohorte' },
  { id: 'coh.costo', control: 'Costo directo de la cohorte' },
  { id: 'ma.Q', control: 'Modos de la cohorte' },
  { id: 'coh.pendientes', control: 'Avisos pendientes al corte' },
  { id: 'ma.cutN', control: 'Corte N/Q del Jack Knife' },
  { id: 'ma.cutD', control: 'Corte D/N del Jack Knife' },
  { id: 'ma.lider.frecuencia', control: 'Líder del Pareto por frecuencia' },
  { id: 'ma.lider.detencion', control: 'Líder del Pareto por detención' },
  { id: 'ma.lider.costo', control: 'Líder del Pareto por costo' },
  { id: `piloto:${PILOT.equipo}.tasa`, control: `Tasa de fallas ${PILOT.equipo}` },
  { id: `piloto:${PILOT.equipo}.mtbf`, control: `MTBF ${PILOT.equipo}` },
  { id: `piloto:${PILOT.equipo}.disp`, control: `Disponibilidad ${PILOT.equipo}` },
  { id: 'bl:Mecánica.listo', control: 'Backlog listo Mecánica' },
  { id: 'bl:Eléctrica.listo', control: 'Backlog listo Eléctrica' },
  { id: 'bl:Instrumentación.listo', control: 'Backlog listo Instrumentación' },
  { id: `eco:${PILOT.equipo}|${PILOT.modo}.beneficio`, control: `Beneficio neto ${PILOT.equipo} · ${PILOT.modo}` },
  { id: 'rcm:K08-01.ruta', control: 'Ruta RCM K08-01' },
  { id: 'rcm:K08-01.politica', control: 'Salida RCM K08-01' },
  { id: 'rcm:K08-02.ruta', control: 'Ruta RCM K08-02' },
  { id: 'rcm:K08-02.politica', control: 'Salida RCM K08-02' },
];
