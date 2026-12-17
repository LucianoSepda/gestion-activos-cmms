// DECISIONES VALIDADAS DEL EXCEL DEL GRUPO (referencia/01_Gestion_Activos_Excel_Base.xlsx),
// importadas a src/case/decisiones_excel.json con scripts/extract_reference.py.
// No son datos de fuente: cada decisión conserva su hoja y fila de origen, se muestra rotulada,
// es editable como copia en el proyecto y solo aplica al activo indicado.
import dec from '../case/decisiones_excel.json';
import type { ScheduleEntry, ScheduleStatus } from './planning';

export interface Origen {
  hoja: string;
  fila: number;
}
const at = (o: Origen) => `${o.hoja}!fila ${o.fila}`;
export const origenTexto = at;
export const DECISIONES_LIBRO = dec.libro;

export const CASE_ID = `ACT010-B · grupo · ${dec.activo.equipo}`;

const fmecaK1 = dec.fmeca[0];
const otPrincipal = String(dec.otDetalle.filas.find((f) => f.campo === 'OT y equipo')?.desarrollo ?? 'TF-06');
export const PILOT = { equipo: dec.activo.equipo, modo: dec.activo.modo, ot: otPrincipal, fmecaId: String(fmecaK1.id) } as const;

export type ValidationState = string;

export interface FmecaCard {
  id: string;
  equipo: string;
  /** Función y estándar según el equipo (decisión); el CSV 01 aporta los datos de fuente. */
  funcionEstandar: string;
  fallaFuncional: string;
  modo: string;
  efecto: string;
  consecuencia: string;
  controles: string;
  evidencia: string;
  accion: string;
  origen: Origen;
}

export const FMECA_DEFAULT: FmecaCard[] = dec.fmeca.map((f) => ({
  id: String(f.id),
  equipo: String(f.equipo),
  funcionEstandar: String(f.funcionEstandar ?? ''),
  fallaFuncional: String(f.fallaFuncional ?? ''),
  modo: String(f.modo ?? ''),
  efecto: String(f.efecto ?? ''),
  consecuencia: String(f.consecuencia ?? ''),
  controles: String(f.controles ?? ''),
  evidencia: String(f.evidencia ?? ''),
  accion: String(f.accion ?? ''),
  origen: { hoja: f.hoja, fila: f.fila },
}));
export const FMECA_NOTE = dec.fmecaNota;

export interface RcmStep {
  code: string;
  answer: string;
}

export interface RcmRoute {
  id: string;
  equipo: string;
  modo: string;
  hseo: string;
  consecuencia: string;
  fallaMultiple: string;
  /** Texto original de la ruta (se compara en Validación). */
  ruta: string;
  steps: RcmStep[];
  /** Rama alternativa declarada en la ruta (p. ej. «Si H4 No: H5 Sí → rediseño obligatorio»). */
  alternativa: string;
  factibilidad: string;
  justificacion: string;
  datoPendiente: string;
  politica: string;
  salida: string;
  tarea: string;
  intervalo: string;
  baseIntervalo: string;
  responsable: string;
  recursos: string;
  aceptacion: string;
  escalamiento: string;
  estado: string;
  ot: string | null;
  otNota: string;
  origen: Origen;
  origenPlan: Origen;
}

/** «S1 No → S2 No → S3 No → S4 No» → pasos con código y respuesta, sin inventar ramas. */
export function parseRoute(ruta: string): { steps: RcmStep[]; alternativa: string } {
  const [main, ...rest] = ruta.split(/\.\s+/);
  const steps = main
    .split('→')
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((s) => {
      const m = /^([A-Z]\d+)\s+(.*)$/.exec(s);
      return m ? { code: m[1], answer: m[2] } : { code: '', answer: s };
    });
  return { steps, alternativa: rest.join('. ').trim() };
}

export const RCM_ROUTES: RcmRoute[] = dec.rcm.map((r) => {
  const plan = dec.plan.find((p) => p.id === r.id)!;
  const prog = dec.programa.find((p) => p.idFmeca === r.id);
  const { steps, alternativa } = parseRoute(String(r.ruta));
  return {
    id: String(r.id),
    equipo: String(r.equipo),
    modo: String(r.modo),
    hseo: String(r.hseo),
    consecuencia: String(r.consecuencia),
    fallaMultiple: String(r.fallaMultiple),
    ruta: String(r.ruta),
    steps,
    alternativa,
    factibilidad: String(r.factibilidad),
    justificacion: String(r.justificacion),
    datoPendiente: String(r.datoPendiente),
    politica: String(plan.politica),
    salida: String(plan.politica),
    tarea: String(plan.tarea),
    intervalo: String(plan.intervalo),
    baseIntervalo: String(plan.baseIntervalo),
    responsable: String(plan.responsable),
    recursos: String(plan.recursos),
    aceptacion: String(plan.aceptacion),
    escalamiento: String(plan.escalamiento),
    estado: String(plan.estado),
    ot: prog ? String(prog.ot) : null,
    otNota: prog ? `${prog.estado}: ${prog.motivo}` : 'Sin OT vinculada en la cartera.',
    origen: { hoja: r.hoja, fila: r.fila },
    origenPlan: { hoja: plan.hoja, fila: plan.fila },
  };
});

/** Datos pendientes de cada ruta: se presentan como supuestos por validar. */
export const PENDIENTES = RCM_ROUTES.map((r) => ({ id: r.id, pendiente: r.datoPendiente, estado: r.estado, origen: r.origen }));

export const RCM_TREE_STATUS =
  'Diagrama_RCM_II.pdf no está disponible en el proyecto. Se muestran las rutas validadas en Decision_RCM del Excel del grupo, con sus códigos y respuestas tal como fueron registrados; la validación de las ramas generales del árbol queda pendiente.';

export const OT_DETAIL: { campo: string; desarrollo: string; fuente: string; origen: Origen }[] = dec.otDetalle.filas.map((f) => ({
  campo: String(f.campo),
  desarrollo: String(f.desarrollo ?? ''),
  fuente: String(f.fuente ?? ''),
  origen: { hoja: f.hoja, fila: f.fila },
}));
export const OT_DETAIL_TITLE = { titulo: dec.otDetalle.titulo, subtitulo: dec.otDetalle.subtitulo };
export const OT_REFERENCIA = dec.otReferencia;

/** Separa el texto del Excel en motivo (primera oración) y acción pendiente (resto). */
function splitMotivo(t: string): { motivo: string; accion: string } {
  const i = t.indexOf('. ');
  return i < 0 ? { motivo: t, accion: '' } : { motivo: t.slice(0, i + 1), accion: t.slice(i + 2) };
}

export const SCHEDULE_DEFAULT: ScheduleEntry[] = dec.programa.map((p) => {
  const prog = p.estado === 'Programada';
  const { motivo, accion } = prog ? { motivo: String(p.motivo ?? ''), accion: '' } : splitMotivo(String(p.motivo ?? ''));
  return {
    ot: String(p.ot),
    status: p.estado as ScheduleStatus,
    fecha: prog ? String(p.fecha ?? '') : '',
    inicio: prog ? String(p.inicio ?? '') : '',
    fin: prog ? String(p.fin ?? '') : '',
    motivo,
    accion,
  };
});
export const SCHEDULE_ORIGIN = Object.fromEntries(dec.programa.map((p) => [String(p.ot), { hoja: p.hoja, fila: p.fila, idFmeca: p.idFmeca as string | null }]));
export const BACKLOG_NOTES = dec.backlogNotas;
export const PROGRAMA_NOTE = dec.programaNota;

export const ESCALATION_NOTE = String(dec.criticidadNotas.find((n) => String(n.texto).includes(dec.activo.equipo))?.texto ?? '');
export const CRITICIDAD_NOTES = dec.criticidadNotas;

export interface FollowUpCard {
  id: 'efecto' | 'ejecucion';
  titulo: string;
  formula: string;
  fuente: string;
  unidad: string;
  responsable: string;
  plazo: string;
  frecuencia: string;
  accionDesvio: string;
  lineaBaseExcel: number | string;
  metaExcel: number | string;
  origen: Origen;
}

export const FOLLOW_UP: FollowUpCard[] = dec.seguimiento.map((s, i) => ({
  id: i === 0 ? 'efecto' : 'ejecucion',
  titulo: `${i === 0 ? 'Efecto' : 'Ejecución'} · ${s.indicador}`,
  formula: String(s.formula),
  fuente: String(s.fuente),
  unidad: String(s.unidad),
  responsable: String(s.responsable),
  plazo: String(s.plazo),
  frecuencia: String(s.frecuencia),
  accionDesvio: String(s.accionDesvio),
  lineaBaseExcel: s.lineaBase as number | string,
  metaExcel: s.meta as number | string,
  origen: { hoja: s.hoja, fila: s.fila },
}));

export const ECONOMIA_NOTE = dec.economia;
export const DIAGNOSTICO = dec.diagnostico;
export const CIERRE = dec.cierre;

export const EXECUTION_STATUS = 'Sin registros de ejecución';
