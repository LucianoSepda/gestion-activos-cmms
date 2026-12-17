import type { Engine, View } from '../core/engine';
import type { HistRecord } from '../core/history';
import type { ProjectState } from '../core/project';
import type { Tone } from './ui';

export type Route = 'resumen' | 'datos' | 'indicadores' | 'malos-actores' | 'criticidad' | 'planificacion' | 'economia' | 'validacion' | 'guia';

export const ROUTES: { id: Route; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'datos', label: 'Datos' },
  { id: 'indicadores', label: 'Indicadores' },
  { id: 'malos-actores', label: 'Malos actores' },
  { id: 'criticidad', label: 'Criticidad y RCM' },
  { id: 'planificacion', label: 'Planificación' },
  { id: 'economia', label: 'Economía' },
  { id: 'validacion', label: 'Validación' },
  { id: 'guia', label: 'Guía y evidencias' },
];

export interface Ctx {
  engine: Engine;
  view: View | null;
  plant: View | null;
  pumps: View | null;
  project: ProjectState;
  update: (fn: (p: ProjectState) => ProjectState) => void;
  go: (r: Route, anchor?: string) => void;
  notify: (msg: string, tone?: Tone) => void;
  showRecords: (title: string, scope: string, recs: HistRecord[]) => void;
  dataLabel: string;
  loteApplied: boolean;
  caseApplies: boolean;
}
