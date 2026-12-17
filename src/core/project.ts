// Proyecto JSON versionado: fuentes (texto completo), decisiones, supuestos, filtros,
// programa y estado del lote. Se valida la estructura al abrir.
import { SOURCES, type LoadedSource, type SourceId, type SourceKind } from './sources';
import type { Filters } from './cohort';
import type { FmecaCard } from './caseDecisions';
import { CASE_ID, FMECA_DEFAULT, PILOT, SCHEDULE_DEFAULT } from './caseDecisions';
import type { ScheduleEntry, ScheduleStatus } from './planning';
import type { Assumptions } from './economics';
import type { LoteState } from './engine';
import registroInicial from '../case/registro_ia.json';

/** Registro de uso de IA (guía P09): una fila por interacción. */
export interface RegistroIA {
  herramienta: string;
  objetivo: string;
  prompt: string;
  propuesta: string;
  comprobacion: string;
  decision: string;
  evidencia: string;
  responsable: string;
}
export const REGISTRO_CAMPOS: (keyof RegistroIA)[] = ['herramienta', 'objetivo', 'prompt', 'propuesta', 'comprobacion', 'decision', 'evidencia', 'responsable'];
/** Interacciones de entregables/04_Registro_IA, precargadas; el equipo las edita y completa el responsable. */
export const REGISTRO_IA_DEFAULT: RegistroIA[] = registroInicial.interacciones;

export const SCHEMA = 'gestion-activos/proyecto';
export const SCHEMA_VERSION = 1;

export interface ScheduleSnapshot {
  label: string;
  at: string;
  schedule: ScheduleEntry[];
  summary: string;
}

export interface ProjectState {
  caseId: string;
  sources: LoadedSource[];
  lote: LoteState;
  filters: Filters;
  fmeca: FmecaCard[];
  schedule: ScheduleEntry[];
  /** Copias editadas de supuestos económicos, por clave "Equipo|Modo". null = entrada vacía (no estimable). */
  econOverrides: Record<string, Assumptions>;
  snapshots: ScheduleSnapshot[];
  notes: string;
  /** Registro de uso de IA editable (Guía y evidencias). */
  registroIA: RegistroIA[];
}

export interface ProjectFile extends ProjectState {
  schema: string;
  version: number;
  savedAt: string;
  app: string;
}

export function initialProject(sources: LoadedSource[] = []): ProjectState {
  return {
    caseId: CASE_ID,
    sources,
    lote: { applied: [] },
    filters: { area: '', familia: '', equipo: '' },
    fmeca: FMECA_DEFAULT.map((c) => ({ ...c })),
    schedule: SCHEDULE_DEFAULT.map((e) => ({ ...e })),
    econOverrides: {},
    snapshots: [],
    notes: '',
    registroIA: REGISTRO_IA_DEFAULT.map((r) => ({ ...r })),
  };
}

export function exportProject(p: ProjectState, savedAt = new Date().toISOString()): string {
  const f: ProjectFile = { schema: SCHEMA, version: SCHEMA_VERSION, savedAt, app: 'Gestión de Activos', ...p };
  return JSON.stringify(f, null, 2);
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const numOrNull = (x: unknown) => x === null || (typeof x === 'number' && Number.isFinite(x));
const STATUSES: ScheduleStatus[] = ['Programada', 'Diferida', 'Retenida'];
const KINDS: SourceKind[] = ['original', 'vista_previa', 'usuario'];
const IDS = SOURCES.map((s) => s.id);

export type ImportResult = { ok: true; project: ProjectState; warnings: string[] } | { ok: false; errors: string[] };

export function importProject(json: string): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (e) {
    return { ok: false, errors: [`JSON inválido: ${(e as Error).message}`] };
  }
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!isObj(data)) return { ok: false, errors: ['El archivo no contiene un objeto de proyecto.'] };
  if (data.schema !== SCHEMA) errors.push(`Esquema desconocido: ${String(data.schema)}`);
  if (data.version !== SCHEMA_VERSION) errors.push(`Versión de esquema ${String(data.version)} no soportada (se espera ${SCHEMA_VERSION}).`);
  if (!Array.isArray(data.sources)) errors.push('Falta la lista de fuentes.');
  else
    data.sources.forEach((s, i) => {
      if (!isObj(s) || !IDS.includes(s.id as SourceId) || !isStr(s.file) || !isStr(s.text) || !KINDS.includes(s.kind as SourceKind)) errors.push(`Fuente ${i + 1} con estructura inválida.`);
    });
  if (!isObj(data.lote) || !Array.isArray(data.lote.applied) || !data.lote.applied.every(isStr)) errors.push('Estado del lote inválido.');
  if (!isObj(data.filters) || !isStr(data.filters.area) || !isStr(data.filters.familia) || !isStr(data.filters.equipo)) errors.push('Filtros inválidos.');
  if (!Array.isArray(data.fmeca) || !data.fmeca.every((c) => isObj(c) && isStr(c.id) && isStr(c.equipo) && isStr(c.modo))) errors.push('Fichas FMECA inválidas.');
  if (
    !Array.isArray(data.schedule) ||
    !data.schedule.every((e) => isObj(e) && isStr(e.ot) && STATUSES.includes(e.status as ScheduleStatus) && isStr(e.fecha) && isStr(e.inicio) && isStr(e.fin) && isStr(e.motivo) && isStr(e.accion))
  )
    errors.push('Programa inválido.');
  if (!isObj(data.econOverrides) || !Object.values(data.econOverrides).every((a) => isObj(a) && ['rf', 'rd', 's', 'm', 'ctrat'].every((k) => numOrNull(a[k]))))
    errors.push('Supuestos económicos inválidos (use número o null).');
  if (!Array.isArray(data.snapshots)) errors.push('Evidencias del programa inválidas.');
  if (data.registroIA !== undefined && (!Array.isArray(data.registroIA) || !data.registroIA.every((r) => isObj(r) && REGISTRO_CAMPOS.every((k) => isStr(r[k])))))
    errors.push('Registro de uso de IA inválido (cada campo debe ser texto).');
  if (errors.length) return { ok: false, errors };
  const d = data as unknown as ProjectFile;
  if (data.registroIA === undefined) warnings.push('El proyecto no traía registro de uso de IA: se cargó el registro precargado.');
  if (d.caseId !== CASE_ID) warnings.push(`El proyecto pertenece a «${d.caseId}». Las decisiones del caso docente no se aplican a otro activo.`);
  return {
    ok: true,
    warnings,
    project: {
      caseId: d.caseId,
      sources: d.sources,
      lote: d.lote,
      filters: d.filters,
      fmeca: d.fmeca,
      schedule: d.schedule,
      econOverrides: d.econOverrides,
      snapshots: d.snapshots,
      notes: isStr(d.notes) ? d.notes : '',
      registroIA: Array.isArray(d.registroIA) ? d.registroIA : REGISTRO_IA_DEFAULT.map((r) => ({ ...r })),
    },
  };
}

/** Las decisiones del caso docente solo aplican si el maestro cargado contiene el activo piloto. */
export function caseDecisionsApply(assetIds: string[] | null): boolean {
  return !!assetIds && assetIds.includes(PILOT.equipo);
}
