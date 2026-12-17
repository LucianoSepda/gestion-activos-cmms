import { auxKey } from './values';
import type { CsvTable } from './csv';

export type SourceId = '00' | '01' | '02' | '03' | '04' | '05' | '06' | '07';
export type FieldType = 'id' | 'texto' | 'fecha_dma' | 'fecha_iso' | 'hora' | 'mes' | 'numero' | 'fraccion' | 'si_no' | 'entero';

export interface FieldDef {
  name: string;
  type: FieldType;
  unit?: string;
  note?: string;
}

export interface SourceDef {
  id: SourceId;
  file: string;
  label: string;
  expectedRows: number;
  key: string;
  relations: string;
  usedFor: string[];
  fields: FieldDef[];
}

const HIST_FIELDS: FieldDef[] = [
  { name: 'OT', type: 'id', note: 'Texto. Apóstrofe inicial como prefijo.' },
  { name: 'Aviso', type: 'id', note: 'Texto; vacío en preventivos y predictivos.' },
  { name: 'Fecha_creación', type: 'fecha_dma', note: 'DD-MM-AAAA HH:mm' },
  { name: 'Fecha_inicio', type: 'fecha_dma', note: 'DD-MM-AAAA HH:mm' },
  { name: 'Fecha_fin', type: 'fecha_dma', note: 'DD-MM-AAAA HH:mm; vacío = sin fin' },
  { name: 'Equipo', type: 'id' },
  { name: 'Unidad', type: 'texto' },
  { name: 'Área', type: 'texto' },
  { name: 'Tipo_equipo', type: 'texto', note: 'Familia' },
  { name: 'Criticidad', type: 'texto', note: 'A/B/C' },
  { name: 'Puesto_trabajo', type: 'texto' },
  { name: 'Tipo_mantenimiento', type: 'texto', note: 'Correctivo / Preventivo / Predictivo' },
  { name: 'Planificado', type: 'si_no' },
  { name: 'Prioridad', type: 'texto' },
  { name: 'Modo_falla', type: 'texto' },
  { name: 'Causa', type: 'texto' },
  { name: 'Síntoma', type: 'texto' },
  { name: 'Descripción', type: 'texto', note: 'Conserva apóstrofes internos.' },
  { name: 'Estado', type: 'texto', note: 'CERRADA / ABIERTA / ...' },
  { name: 'Downtime_h', type: 'numero', unit: 'h' },
  { name: 'Horas_mano_obra', type: 'numero', unit: 'HH' },
  { name: 'Costo_repuestos_CLP', type: 'numero', unit: 'CLP' },
  { name: 'Costo_externo_CLP', type: 'numero', unit: 'CLP' },
  { name: 'Costo_total_CLP', type: 'numero', unit: 'CLP', note: 'Costo directo' },
  { name: 'Duración_OT_h', type: 'numero', unit: 'h' },
];

export const SOURCES: SourceDef[] = [
  {
    id: '00',
    file: '00_Descarga_CMMS.csv',
    label: 'Historial CMMS',
    expectedRows: 1587,
    key: 'OT (identificador de registro); Aviso para la cohorte',
    relations: 'Equipo → 01, 06; Equipo + Modo_falla → economía',
    usedFor: ['Calidad de datos', 'Cohorte e indicadores de planta', 'Pareto y Jack Knife', 'H0 y C0 de economía', 'Lote 07'],
    fields: HIST_FIELDS,
  },
  {
    id: '01',
    file: '01_Maestro_activos.csv',
    label: 'Maestro de activos piloto',
    expectedRows: 6,
    key: 'Equipo',
    relations: 'Equipo → 02, 03, 04, 06; Equipo + Modo_escenario → 03',
    usedFor: ['Pilotos', 'Criticidad y matriz', 'Función y estándar FMECA'],
    fields: [
      { name: 'Equipo', type: 'id' },
      { name: 'Unidad', type: 'texto' },
      { name: 'Área', type: 'texto' },
      { name: 'Tipo_equipo', type: 'texto' },
      { name: 'Criticidad', type: 'texto', note: 'A/B/C original' },
      { name: 'Función', type: 'texto' },
      { name: 'Estándar', type: 'texto' },
      { name: 'Redundancia', type: 'texto' },
      { name: 'Modo_escenario', type: 'texto' },
      { name: 'Seguridad_1_a_5', type: 'entero', unit: '1–5' },
      { name: 'Ambiente_1_a_5', type: 'entero', unit: '1–5' },
      { name: 'Producción_1_a_5', type: 'entero', unit: '1–5' },
      { name: 'Consecuencia_simulada', type: 'texto' },
    ],
  },
  {
    id: '02',
    file: '02_Parte_operacion.csv',
    label: 'Parte de operación mensual',
    expectedRows: 72,
    key: 'Equipo + Mes',
    relations: 'Equipo → 01',
    usedFor: ['Tasa de fallas', 'MTBF', 'Disponibilidad', 'Línea base de seguimiento'],
    fields: [
      { name: 'Equipo', type: 'id' },
      { name: 'Mes', type: 'mes', note: 'AAAA-MM' },
      { name: 'Horas_requeridas', type: 'numero', unit: 'h' },
      { name: 'Horas_marcha', type: 'numero', unit: 'h' },
      { name: 'Horas_indisponibles_en_ventana', type: 'numero', unit: 'h' },
    ],
  },
  {
    id: '03',
    file: '03_Fallas_confirmadas.csv',
    label: 'Fallas confirmadas por ocurrencia',
    expectedRows: 50,
    key: 'Aviso',
    relations: 'Equipo → 01; Equipo + Modo_falla → escenario',
    usedFor: ['Tasa de fallas', 'MTBF', 'Frecuencia del escenario', 'Línea base de recurrencia'],
    fields: [
      { name: 'Aviso', type: 'id' },
      { name: 'OT', type: 'id' },
      { name: 'Equipo', type: 'id' },
      { name: 'Fecha_hora_ocurrencia', type: 'fecha_iso' },
      { name: 'Modo_falla', type: 'texto' },
      { name: 'Estado_al_corte', type: 'texto', note: 'Incluye eventos sin cierre' },
    ],
  },
  {
    id: '04',
    file: '04_Cartera_OT.csv',
    label: 'Cartera de OT',
    expectedRows: 10,
    key: 'OT_simulada',
    relations: 'Especialidad → 05; Equipo → 01',
    usedFor: ['Backlog', 'Programa semanal', 'Ficha de OT'],
    fields: [
      { name: 'OT_simulada', type: 'id' },
      { name: 'Equipo', type: 'id' },
      { name: 'Alcance_preliminar', type: 'texto' },
      { name: 'Especialidad', type: 'texto' },
      { name: 'Tecnicos_simultaneos', type: 'numero', unit: 'técnicos' },
      { name: 'Duracion_h', type: 'numero', unit: 'h' },
      { name: 'HH_pendientes', type: 'numero', unit: 'HH' },
      { name: 'Fecha_ventana', type: 'fecha_iso' },
      { name: 'Desde', type: 'hora' },
      { name: 'Hasta', type: 'hora' },
      { name: 'Fecha_limite', type: 'fecha_iso' },
      { name: 'Prioridad_registrada', type: 'texto' },
      { name: 'Materiales_listos', type: 'si_no' },
      { name: 'Permisos_listos', type: 'si_no' },
      { name: 'Alcance_listo', type: 'si_no' },
    ],
  },
  {
    id: '05',
    file: '05_Capacidad_semanal.csv',
    label: 'Capacidad diaria por especialidad',
    expectedRows: 15,
    key: 'Fecha + Especialidad',
    relations: 'Especialidad → 04',
    usedFor: ['Backlog en semanas', 'HH diarias', 'Dotación simultánea', 'Turno'],
    fields: [
      { name: 'Fecha', type: 'fecha_iso' },
      { name: 'Especialidad', type: 'texto' },
      { name: 'Max_tecnicos_simultaneos', type: 'numero', unit: 'técnicos' },
      { name: 'Turno_desde', type: 'hora' },
      { name: 'Turno_hasta', type: 'hora' },
      { name: 'Capacidad_neta_HH', type: 'numero', unit: 'HH/día' },
    ],
  },
  {
    id: '06',
    file: '06_Tratamientos.csv',
    label: 'Tratamientos evaluables',
    expectedRows: 6,
    key: 'Equipo + Modo_escenario',
    relations: 'Equipo + Modo_escenario → cohorte 00 (H0, C0)',
    usedFor: ['Economía: rf, rd, s, m y Ctrat'],
    fields: [
      { name: 'Equipo', type: 'id' },
      { name: 'Modo_escenario', type: 'texto' },
      { name: 'Accion_evaluable', type: 'texto' },
      { name: 'Reduccion_frecuencia_fraccion', type: 'fraccion', unit: '0–1' },
      { name: 'Reduccion_detencion_media_fraccion', type: 'fraccion', unit: '0–1' },
      { name: 'Fraccion_detencion_con_perdida_productiva', type: 'fraccion', unit: '0–1' },
      { name: 'Margen_perdido_CLP_por_h', type: 'numero', unit: 'CLP/h' },
      { name: 'Costo_anual_tratamiento_CLP', type: 'numero', unit: 'CLP/año' },
    ],
  },
  {
    id: '07',
    file: '07_Lote_prueba.csv',
    label: 'Lote de prueba',
    expectedRows: 4,
    key: 'Mismos 25 campos del historial',
    relations: 'Se agrega a una copia de 00; no modifica 02, 03 ni 04',
    usedFor: ['Actualización base + lote', 'Prueba de duplicado, abierto y preventiva'],
    fields: HIST_FIELDS,
  },
];

export const SOURCE_BY_ID = Object.fromEntries(SOURCES.map((s) => [s.id, s])) as Record<SourceId, SourceDef>;

export type SourceKind = 'original' | 'vista_previa' | 'usuario';

export interface LoadedSource {
  id: SourceId;
  file: string;
  kind: SourceKind;
  text: string;
}

/** Identifica la fuente por el prefijo del nombre de archivo (00_ ... 07_). */
export function identifySource(fileName: string): SourceId | null {
  const m = /(?:^|[\\/])(0[0-7])_[^\\/]*\.csv$/i.exec(fileName);
  return m ? (m[1] as SourceId) : null;
}

/** Relaciona encabezados reales con los esperados usando la clave auxiliar sin tildes. */
export function mapHeaders(table: CsvTable, def: SourceDef): { map: Record<string, string>; missing: string[]; extra: string[] } {
  const byAux = new Map(table.headers.map((h) => [auxKey(h), h]));
  const map: Record<string, string> = {};
  const missing: string[] = [];
  for (const f of def.fields) {
    const real = byAux.get(auxKey(f.name));
    if (real !== undefined) map[f.name] = real;
    else missing.push(f.name);
  }
  const used = new Set(Object.values(map));
  const extra = table.headers.filter((h) => !used.has(h));
  return { map, missing, extra };
}

/** Qué cálculos dependen de cada fuente ausente. */
export function missingImpact(present: Set<SourceId>): { id: SourceId; file: string; affects: string[] }[] {
  return SOURCES.filter((s) => !present.has(s.id)).map((s) => ({ id: s.id, file: s.file, affects: s.usedFor }));
}
