// Tipificación de adjuntos 01–06. Conserva archivo y fila de cada registro.
import type { CsvTable } from './csv';
import { SOURCE_BY_ID, mapHeaders, type SourceId } from './sources';
import { normalizeText, parseIsoDateTime, parseMonth, parseNumber, parseTime, type Parsed } from './values';

export interface Ref {
  id: string;
  file: string;
  row: number;
}

function rowsOf(table: CsvTable, sid: SourceId) {
  const def = SOURCE_BY_ID[sid];
  const { map, missing } = mapHeaders(table, def);
  const issues = missing.map((m) => `${table.file}: falta el campo «${m}»`);
  const rows = table.rows.map((r) => {
    const t: Record<string, string> = {};
    for (const f of def.fields) t[f.name] = map[f.name] !== undefined ? normalizeText(r.values[map[f.name]]) : '';
    return { ref: { id: `${table.file}#${r.row}`, file: table.file, row: r.row } as Ref, t };
  });
  return { rows, issues };
}

export interface Asset {
  ref: Ref;
  equipo: string;
  unidad: string;
  area: string;
  familia: string;
  abc: string;
  funcion: string;
  estandar: string;
  redundancia: string;
  modo: string;
  seg: Parsed<number>;
  amb: Parsed<number>;
  prod: Parsed<number>;
  consecuencia: string;
}

export function typeAssets(table: CsvTable) {
  const { rows, issues } = rowsOf(table, '01');
  const items: Asset[] = rows.map(({ ref, t }) => ({
    ref,
    equipo: t['Equipo'],
    unidad: t['Unidad'],
    area: t['Área'],
    familia: t['Tipo_equipo'],
    abc: t['Criticidad'],
    funcion: t['Función'],
    estandar: t['Estándar'],
    redundancia: t['Redundancia'],
    modo: t['Modo_escenario'],
    seg: parseNumber(t['Seguridad_1_a_5']),
    amb: parseNumber(t['Ambiente_1_a_5']),
    prod: parseNumber(t['Producción_1_a_5']),
    consecuencia: t['Consecuencia_simulada'],
  }));
  return { items, issues };
}

export interface OperationRow {
  ref: Ref;
  equipo: string;
  mes: Parsed<string>;
  req: Parsed<number>;
  marcha: Parsed<number>;
  indisp: Parsed<number>;
}

export function typeOperation(table: CsvTable) {
  const { rows, issues } = rowsOf(table, '02');
  const items: OperationRow[] = rows.map(({ ref, t }) => ({
    ref,
    equipo: t['Equipo'],
    mes: parseMonth(t['Mes']),
    req: parseNumber(t['Horas_requeridas']),
    marcha: parseNumber(t['Horas_marcha']),
    indisp: parseNumber(t['Horas_indisponibles_en_ventana']),
  }));
  return { items, issues };
}

export interface FailureEvent {
  ref: Ref;
  aviso: string;
  ot: string;
  equipo: string;
  ocurrencia: Parsed<number>;
  modo: string;
  estado: string;
}

export function typeFailures(table: CsvTable) {
  const { rows, issues } = rowsOf(table, '03');
  const items: FailureEvent[] = rows.map(({ ref, t }) => ({
    ref,
    aviso: t['Aviso'],
    ot: t['OT'],
    equipo: t['Equipo'],
    ocurrencia: parseIsoDateTime(t['Fecha_hora_ocurrencia']),
    modo: t['Modo_falla'],
    estado: t['Estado_al_corte'],
  }));
  return { items, issues };
}

export interface WorkOrder {
  ref: Ref;
  ot: string;
  equipo: string;
  alcance: string;
  especialidad: string;
  tecnicos: Parsed<number>;
  duracion: Parsed<number>;
  hh: Parsed<number>;
  fechaVentana: Parsed<number>;
  desde: Parsed<number>;
  hasta: Parsed<number>;
  fechaLimite: Parsed<number>;
  prioridad: string;
  materiales: string;
  permisos: string;
  alcanceListo: string;
  listo: boolean;
}

export function typeWorkOrders(table: CsvTable) {
  const { rows, issues } = rowsOf(table, '04');
  const si = (s: string) => s.toLocaleLowerCase('es') === 'sí' || s.toLowerCase() === 'si';
  const items: WorkOrder[] = rows.map(({ ref, t }) => ({
    ref,
    ot: t['OT_simulada'],
    equipo: t['Equipo'],
    alcance: t['Alcance_preliminar'],
    especialidad: t['Especialidad'],
    tecnicos: parseNumber(t['Tecnicos_simultaneos']),
    duracion: parseNumber(t['Duracion_h']),
    hh: parseNumber(t['HH_pendientes']),
    fechaVentana: parseIsoDateTime(t['Fecha_ventana']),
    desde: parseTime(t['Desde']),
    hasta: parseTime(t['Hasta']),
    fechaLimite: parseIsoDateTime(t['Fecha_limite']),
    prioridad: t['Prioridad_registrada'],
    materiales: t['Materiales_listos'],
    permisos: t['Permisos_listos'],
    alcanceListo: t['Alcance_listo'],
    listo: si(t['Materiales_listos']) && si(t['Permisos_listos']) && si(t['Alcance_listo']),
  }));
  return { items, issues };
}

export interface CapacityRow {
  ref: Ref;
  fecha: Parsed<number>;
  especialidad: string;
  maxTec: Parsed<number>;
  turnoDesde: Parsed<number>;
  turnoHasta: Parsed<number>;
  hh: Parsed<number>;
}

export function typeCapacity(table: CsvTable) {
  const { rows, issues } = rowsOf(table, '05');
  const items: CapacityRow[] = rows.map(({ ref, t }) => ({
    ref,
    fecha: parseIsoDateTime(t['Fecha']),
    especialidad: t['Especialidad'],
    maxTec: parseNumber(t['Max_tecnicos_simultaneos']),
    turnoDesde: parseTime(t['Turno_desde']),
    turnoHasta: parseTime(t['Turno_hasta']),
    hh: parseNumber(t['Capacidad_neta_HH']),
  }));
  return { items, issues };
}

export interface Treatment {
  ref: Ref;
  equipo: string;
  modo: string;
  accion: string;
  rf: Parsed<number>;
  rd: Parsed<number>;
  s: Parsed<number>;
  m: Parsed<number>;
  ctrat: Parsed<number>;
}

export function typeTreatments(table: CsvTable) {
  const { rows, issues } = rowsOf(table, '06');
  const items: Treatment[] = rows.map(({ ref, t }) => ({
    ref,
    equipo: t['Equipo'],
    modo: t['Modo_escenario'],
    accion: t['Accion_evaluable'],
    rf: parseNumber(t['Reduccion_frecuencia_fraccion']),
    rd: parseNumber(t['Reduccion_detencion_media_fraccion']),
    s: parseNumber(t['Fraccion_detencion_con_perdida_productiva']),
    m: parseNumber(t['Margen_perdido_CLP_por_h']),
    ctrat: parseNumber(t['Costo_anual_tratamiento_CLP']),
  }));
  return { items, issues };
}
