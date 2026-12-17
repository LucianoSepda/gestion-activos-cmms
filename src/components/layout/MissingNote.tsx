import type { Route } from '../context';
import type { SourceId } from '../../core/sources';
import { Note } from '../ui';
import { SECTION_SOURCES } from './sections';

/** Qué deja de calcularse cuando falta cada fuente (sin inventar valores). */
export const MISSING_TEXT: Record<SourceId, string> = {
  '00': 'Falta el historial CMMS (CSV 00): cohorte, Pareto, Jack Knife, tendencia y H0/C0 no son estimables.',
  '01': 'Falta el maestro de activos (CSV 01): pilotos, matriz de criticidad y función/estándar no están disponibles.',
  '02': 'Disponibilidad, tasa de fallas y MTBF no estimables: falta el parte de operación (CSV 02).',
  '03': 'Tasa de fallas, MTBF y frecuencia de los escenarios no estimables: faltan las fallas confirmadas (CSV 03).',
  '04': 'Backlog y programa no disponibles: falta la cartera de OT (CSV 04).',
  '05': 'Backlog en semanas y comprobación del programa no estimables: falta la capacidad semanal (CSV 05).',
  '06': 'Evaluación económica no estimable: faltan los tratamientos (CSV 06).',
  '07': 'No se puede aplicar la actualización: falta el lote de prueba (CSV 07).',
};

/** Aviso al inicio de cada vista con las fuentes que le faltan y lo que no se calcula. */
export function MissingNote({ route, present }: { route: Route; present: Set<SourceId> }) {
  const missing = SECTION_SOURCES[route].filter((id) => !present.has(id));
  if (!missing.length) return null;
  return (
    <div style={{ marginBottom: 'var(--space-4)' }}>
      <Note tone="pend">
        <strong>Fuentes faltantes en esta vista.</strong> Las partes con datos siguen operativas; no se muestran valores inventados.
        <ul className="plain">
          {missing.map((id) => (
            <li key={id}>{MISSING_TEXT[id]}</li>
          ))}
        </ul>
      </Note>
    </div>
  );
}
