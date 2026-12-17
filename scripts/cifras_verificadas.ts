// E0 · Congela las cifras verificadas para los entregables.
// Recalcula con el motor (src/core) sobre los datos del caso docente, Base y Base + lote 07,
// y toma el valor Excel de cada control en tests/reference/*.json (valores guardados de los libros
// del grupo). Escribe entregables/00_cifras_verificadas.json y .md. No estima nada: si la plataforma
// no calcula una cifra, queda «PENDIENTE».
// Uso: npx vite-node scripts/cifras_verificadas.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { computeEngine, loteEffects, applyLote, fingerprint, type Sources } from '../src/core/engine';
import { concordance, platformMap, type DecisionTexts, type RefBook, type RefValue, type ConcordanceRow } from '../src/core/validation';
import { SOURCES, type LoadedSource } from '../src/core/sources';
import { conformidad } from '../src/core/rcm';
import { SCHEDULE_DEFAULT, RCM_ROUTES, PILOT, FMECA_DEFAULT, FOLLOW_UP } from '../src/core/caseDecisions';
import dec from '../src/case/decisiones_excel.json';
import base from '../tests/reference/excel_base.json';
import lote from '../tests/reference/excel_lote.json';
import explicadas from '../tests/reference/diferencias_explicadas.json';
import { EQUIPO, integrantesVisibles } from '../src/config/equipo';

const ROOT = resolve(__dirname, '..');
const CASE = resolve(ROOT, 'public/data/vista_previa_excel');
const OUT = resolve(ROOT, 'entregables');

const sources: Sources = {};
for (const s of SOURCES) sources[s.id] = { id: s.id, file: s.file, kind: 'vista_previa', text: readFileSync(resolve(CASE, s.file), 'utf8') } as LoadedSource;

const texts: DecisionTexts = {
  activo: { equipo: PILOT.equipo, modo: PILOT.modo },
  rcm: Object.fromEntries(RCM_ROUTES.map((r) => [r.id, { hseo: r.hseo, consecuencia: r.consecuencia, ruta: r.ruta, politica: r.politica }])),
};
const eBase = computeEngine(sources, false);
const eLote = computeEngine(sources, true);
const mapBase = platformMap(eBase, SCHEDULE_DEFAULT, texts);
const mapLote = platformMap(eLote, SCHEDULE_DEFAULT, texts);
const rowsBase = concordance(base as RefBook, mapBase);
const rowsLote = concordance(lote as RefBook, mapLote);
const refBase = new Map(rowsBase.map((r) => [r.id, r]));
const refLote = new Map(rowsLote.map((r) => [r.id, r]));

const FUENTE: Record<string, { motor: string; archivos: string; periodo: string }> = {
  'Calidad y cohorte': { motor: 'src/core/history.ts + cohort.ts', archivos: '00_Descarga_CMMS.csv', periodo: 'Creación 2025, cierre al 31/12/2025' },
  Claves: { motor: 'src/core/history.ts + cohort.ts', archivos: '00_Descarga_CMMS.csv', periodo: '2025' },
  Tipos: { motor: 'src/core/engine.ts (resumen por tipo)', archivos: '00_Descarga_CMMS.csv', periodo: 'OT creadas y cerradas en 2025' },
  Tendencia: { motor: 'src/core/engine.ts (tendencia)', archivos: '00_Descarga_CMMS.csv', periodo: 'Mes de creación 2025' },
  'Malos actores': { motor: 'src/core/badActors.ts', archivos: '00_Descarga_CMMS.csv', periodo: 'Cohorte correctiva cerrada 2025' },
  Bombas: { motor: 'src/core/badActors.ts (familia Bomba centrífuga)', archivos: '00_Descarga_CMMS.csv', periodo: 'Cohorte correctiva cerrada 2025' },
  Pilotos: { motor: 'src/core/pilots.ts', archivos: '02_Parte_operacion.csv + 03_Fallas_confirmadas.csv', periodo: 'Ocurrencias y exposición 2025' },
  Criticidad: { motor: 'src/core/criticality.ts', archivos: '01_Maestro_activos.csv + 03_Fallas_confirmadas.csv', periodo: 'Fallas confirmadas 2025' },
  Programa: { motor: 'src/core/planning.ts', archivos: '04_Cartera_OT.csv + 05_Capacidad_semanal.csv', periodo: 'Semana 05–09/01/2026' },
  Economía: { motor: 'src/core/economics.ts', archivos: '00_Descarga_CMMS.csv + 06_Tratamientos.csv', periodo: 'Cohorte 2025 del equipo y modo · CLP/año' },
  Seguimiento: { motor: 'src/core/economics.ts', archivos: '00_Descarga_CMMS.csv + 06_Tratamientos.csv', periodo: 'Cohorte 2025 del equipo y modo' },
  Decisiones: { motor: 'src/core/rcm.ts (Diagrama_RCM_II.pdf)', archivos: 'Decision_RCM del Excel del grupo', periodo: '—' },
  Lote: { motor: 'src/core/engine.ts (lote 07)', archivos: '00_Descarga_CMMS.csv + 07_Lote_prueba.csv', periodo: '2025' },
};

/** Cifras pedidas por E0 (ids de los controles del Excel). */
const SECCIONES: { titulo: string; ids: string[] }[] = [
  { titulo: 'Calidad de datos', ids: ['cal.recibidas', 'cal.duplicados', 'cal.fin_invertido', 'cal.tratadas', 'cal.ot_unicas', 'cal.avisos_unicos', 'cal.fin_igual', 'cal.fin_vacio', 'cal.det_mayor_original', 'cal.det_mayor_tratado', 'cal.correctivo_sin_dato'] },
  { titulo: 'Cohorte correctiva cerrada 2025', ids: ['coh.candidatas', 'coh.avisos', 'coh.detencion', 'coh.costo', 'coh.pendientes', 'coh.dn', 'coh.costo_aviso'] },
  { titulo: 'Mezcla por tipo', ids: ['tipo:Correctivo.ot', 'tipo:Correctivo.hh', 'tipo:Correctivo.costo', 'tipo:Correctivo.fraccion', 'tipo:Preventivo.ot', 'tipo:Preventivo.hh', 'tipo:Preventivo.costo', 'tipo:Preventivo.fraccion', 'tipo:Predictivo.ot', 'tipo:Predictivo.hh', 'tipo:Predictivo.costo', 'tipo:Predictivo.fraccion', 'mezcla.ot'] },
  { titulo: 'Malos actores · planta', ids: ['ma.N', 'ma.Q', 'ma.D', 'ma.cutN', 'ma.cutD', 'ma.lider.frecuencia', 'ma.lider.detencion', 'ma.lider.costo', 'ma.orden.frecuencia', 'ma.orden.detencion', 'ma.orden.costo'] },
  { titulo: 'Tendencia mensual (mes de creación)', ids: (base as RefBook).controles.filter((c) => c.id.startsWith('mes:')).map((c) => c.id) },
  { titulo: 'Modos destacados · planta', ids: ['Temperatura rodamiento alta', 'Vibración alta', 'Fuga sello mecánico', 'Alta temperatura descarga', 'Cavitación', 'Bajo caudal', 'Falla sello'].flatMap((m) => ['avisos', 'detencion', 'costo', 'cuadrante'].map((k) => `modo:${m}.${k}`)) },
  { titulo: 'Malos actores · bombas centrífugas', ids: ['bo.N', 'bo.Q', 'bo.D', 'bo.cutN', 'bo.cutD', 'bo.orden.frecuencia', 'bo.orden.detencion', 'bo.orden.costo'] },
  { titulo: 'Modos · bombas centrífugas', ids: (base as RefBook).controles.filter((c) => c.id.startsWith('bomba:')).map((c) => c.id) },
  { titulo: 'Indicadores de los seis pilotos', ids: ['U-600-P-009', 'U-100-P-029', 'U-300-P-036', 'U-500-P-028', 'U-300-K-010', 'U-100-K-008'].flatMap((e) => ['req', 'marcha', 'indisp', 'eventos', 'tasa', 'mtbf', 'disp'].map((k) => `piloto:${e}.${k}`)) },
  { titulo: 'Matriz de criticidad', ids: ['U-600-P-009', 'U-100-K-008'].flatMap((e) => ['abc', 'eventos', 'frecuencia', 'seguridad', 'ambiente', 'produccion', 'riesgo', 'clase', 'escalamiento'].map((k) => `esc:${e}.${k}`)) },
  { titulo: 'Rutas RCM II', ids: ['rcm:K08-01.rama', 'rcm:K08-01.ruta', 'rcm:K08-01.politica', 'rcm:K08-02.rama', 'rcm:K08-02.ruta', 'rcm:K08-02.politica'] },
  { titulo: 'Backlog por especialidad', ids: ['Mecánica', 'Eléctrica', 'Instrumentación'].flatMap((e) => ['pendientes', 'listas', 'capacidad', 'total', 'listo'].map((k) => `bl:${e}.${k}`)) },
  {
    titulo: 'Programa 05–09/01/2026',
    ids: (base as RefBook).controles.filter((c) => c.id.startsWith('ot:') || c.id.startsWith('cot:')).map((c) => c.id),
  },
  { titulo: 'Evaluación económica', ids: ['H0', 'C0', 'rf', 'rd', 's', 'm', 'ctrat', 'H1', 'L0', 'L1', 'beneficio', 'borde0.H1', 'borde0.beneficio', 'borde1.H1', 'borde1.beneficio'].map((k) => `eco:U-100-K-008|Falla sello.${k}`) },
  { titulo: 'Seguimiento', ids: ['seg.linea_base', 'seg.meta'] },
  { titulo: 'Lote 07 por fila', ids: (lote as RefBook).controles.filter((c) => c.id.startsWith('lote:')).map((c) => c.id) },
];

type Valor = RefValue | null;
interface Cifra {
  id: string;
  seccion: string;
  prueba: string;
  unidad: string;
  poblacion: string;
  periodo: string;
  fuente: { motor: string; archivos: string };
  tolerancia: number | null;
  base: { plataforma: Valor; excel: Valor; celda: string | null; estado: string; diferencia: number | null };
  lote: { plataforma: Valor; excel: Valor; celda: string | null; estado: string; diferencia: number | null };
  nota?: string;
}

const pend = (v: Valor | undefined): Valor => (v === undefined || v === null ? 'PENDIENTE' : v);
const estadoSin = (calc: Valor | undefined) => (calc === undefined || calc === null ? 'PENDIENTE' : 'Sin control en el libro');

function lado(map: Map<string, Valor>, ref: Map<string, ConcordanceRow>, id: string) {
  const r = ref.get(id);
  const calc = map.get(id);
  if (r) return { plataforma: pend(r.calculado), excel: r.valor, celda: `${r.libro}!${r.hoja}!${r.celda}`, estado: r.estado, diferencia: r.diferencia };
  return { plataforma: pend(calc), excel: null, celda: null, estado: estadoSin(calc), diferencia: null };
}

const cifras: Cifra[] = [];
for (const sec of SECCIONES) {
  for (const id of sec.ids) {
    const meta = refBase.get(id) ?? refLote.get(id);
    if (!meta) throw new Error(`Sin control para ${id}`);
    const grupo = id.startsWith('lote:') ? 'Lote' : meta.grupo;
    const f = FUENTE[grupo] ?? FUENTE['Calidad y cohorte'];
    const ex = explicadas.diferencias.find((d) => d.id === id);
    cifras.push({
      id,
      seccion: sec.titulo,
      prueba: meta.prueba,
      unidad: meta.unidad,
      poblacion: meta.poblacion,
      periodo: f.periodo,
      fuente: { motor: f.motor, archivos: f.archivos },
      tolerancia: meta.tolerancia,
      base: id.startsWith('lote:') ? { plataforma: null, excel: null, celda: null, estado: 'No aplica', diferencia: null } : lado(mapBase, refBase, id),
      lote: lado(mapLote, refLote, id),
      ...(ex ? { nota: `Diferencia explicada (${ex.libro}): ${ex.causa}` } : {}),
    });
  }
}

// Escenarios de la matriz sin control en el libro (el Excel aplica la matriz a dos escenarios).
const otrosEscenarios = eBase.scenarios
  .filter((s) => !['U-600-P-009', 'U-100-K-008'].includes(s.equipo))
  .map((s) => ({ equipo: s.equipo, modo: s.modo, abc: s.abc, eventos: s.events, frecuencia: s.freq, seguridad: s.seg, ambiente: s.amb, produccion: s.prod, severidad: s.maxSev, riesgo: s.risk, clase: s.clase, escalamiento: s.escalate }));

// Lote: efecto por registro e idempotencia (reaplicar no suma filas).
const loteText = sources['07']!.text;
const a1 = applyLote({ applied: [] }, loteText);
const a2 = applyLote(a1.state, loteText);
const efectos = loteEffects(eLote).map((x) => ({ archivo: x.rec.file, fila: x.rec.row, ot: x.rec.ot, aviso: x.rec.aviso, equipo: x.rec.equipo, efecto: x.effect, detalle: x.detail }));

const rutas = RCM_ROUTES.map((r) => {
  const c = conformidad(r);
  return {
    id: r.id,
    equipo: r.equipo,
    modo: r.modo,
    respuestasHSEO: r.hseo,
    rama: c.recorrido.rama,
    rutaExcel: r.ruta,
    rutaDiagrama: c.rutaDiagrama,
    salida: c.recorrido.salida,
    politicaExcel: r.politica,
    politicaDiagrama: c.politicaDiagrama,
    criterios: c.recorrido.criterios,
    problemasConElDiagrama: c.problemas,
    tarea: r.tarea,
    intervalo: r.intervalo,
    baseIntervalo: r.baseIntervalo,
    responsableExcel: r.responsable,
    recursos: r.recursos,
    aceptacion: r.aceptacion,
    escalamiento: r.escalamiento,
    estado: r.estado,
    ot: r.ot,
    datoPendiente: r.datoPendiente,
    origen: `${r.origen.hoja}!fila ${r.origen.fila}`,
  };
});

const resumen = (rows: ConcordanceRow[]) => ({ controles: rows.length, coincide: rows.filter((r) => r.estado === 'Coincide').length, difiere: rows.filter((r) => r.estado === 'Difiere').length, pendiente: rows.filter((r) => r.estado === 'Pendiente').length });
const git = (c: string) => {
  try {
    return execSync(c, { cwd: ROOT }).toString().trim();
  } catch {
    return 'PENDIENTE';
  }
};

const out = {
  titulo: 'Cifras verificadas · Gestión de Activos ACT010-B',
  institucion: `${EQUIPO.institucion} · ${EQUIPO.sede} · ${EQUIPO.carrera} · ${EQUIPO.curso}`,
  integrantes: integrantesVisibles().map((p) => p.nombre),
  generado: new Date().toISOString(),
  commit: git('git rev-parse --short HEAD'),
  nota: 'Valor plataforma = motor de src/core sobre los datos del caso docente (public/data/vista_previa_excel/). Valor Excel = valor guardado en los libros del grupo (tests/reference/*.json, extraídos de referencia/). Los documentos de entrega leen sus cifras de este archivo.',
  datos: { origen: 'Datos del caso docente (public/data/vista_previa_excel/, extraídos de las hojas fuente del libro docente)', archivos: SOURCES.map((s) => s.file) },
  libros: [base, lote].map((b) => ({ libro: (b as RefBook).libro, version: (b as RefBook).version, sha256: (b as RefBook).sha256 })),
  concordancia: { base: resumen(rowsBase), lote: resumen(rowsLote), diferenciasExplicadas: explicadas.diferencias },
  activoPriorizado: { equipo: PILOT.equipo, modo: PILOT.modo, ot: PILOT.ot, fmeca: FMECA_DEFAULT.map((f) => f.id) },
  cifras,
  matrizOtrosEscenarios: otrosEscenarios,
  rutasRCM: rutas,
  seguimientoExcel: FOLLOW_UP.map((s) => ({ indicador: s.titulo, formula: s.formula, lineaBase: s.lineaBaseExcel, meta: s.metaExcel, unidad: s.unidad, responsable: s.responsable, plazo: s.plazo, frecuencia: s.frecuencia, origen: `${s.origen.hoja}!fila ${s.origen.fila}` })),
  lote: {
    filasLote: sources['07']!.text.trim().split('\n').length - 1,
    efectos,
    reaplicar: { primeraVez: a1.changed, segundaVez: a2.changed, huellas: a2.state.applied.length, huella: fingerprint(loteText) },
  },
  economia: dec.economia,
  /** Textos de decisión del Excel del grupo (no son cifras calculadas): FMECA, OT detallada, programa y diagnóstico. */
  textosExcel: {
    fmeca: FMECA_DEFAULT.map((f) => ({ ...f, origen: `${f.origen.hoja}!fila ${f.origen.fila}` })),
    otDetalle: { titulo: dec.otDetalle.titulo, subtitulo: dec.otDetalle.subtitulo, filas: dec.otDetalle.filas.map((x) => ({ campo: x.campo, desarrollo: x.desarrollo, fuente: x.fuente, origen: `${x.hoja}!fila ${x.fila}` })) },
    programa: dec.programa.map((x) => ({ ot: x.ot, estado: x.estado, fecha: x.fecha, inicio: x.inicio, fin: x.fin, motivo: x.motivo, idFmeca: x.idFmeca, origen: `${x.hoja}!fila ${x.fila}` })),
    backlogNotas: dec.backlogNotas,
    programaNota: dec.programaNota,
    criticidadNotas: dec.criticidadNotas,
    diagnostico: dec.diagnostico,
    cierre: dec.cierre,
  },
};

// ---------- Markdown ----------
const nf = (x: number) => (Number.isInteger(x) ? x.toLocaleString('es-CL') : x.toLocaleString('es-CL', { maximumFractionDigits: 6 }));
const show = (v: Valor | undefined): string => (v === null || v === undefined ? '—' : Array.isArray(v) ? (v.length <= 6 ? v.join(', ') : `${v.length} elementos`) : typeof v === 'number' ? nf(v) : String(v).replace(/\|/g, '/'));
const md: string[] = [];
md.push(`# ${out.titulo}`, '', out.institucion, '', `Integrantes: ${out.integrantes.join(', ')}`, '', `Generado: ${out.generado.slice(0, 10)} · commit \`${out.commit}\` · \`npx vite-node scripts/cifras_verificadas.ts\``, '', `> ${out.nota}`, '');
md.push('## Resumen de concordancia', '', '| Libro | Controles | Coincide | Difiere | Pendiente |', '|---|---:|---:|---:|---:|');
md.push(`| Excel Base | ${out.concordancia.base.controles} | ${out.concordancia.base.coincide} | ${out.concordancia.base.difiere} | ${out.concordancia.base.pendiente} |`);
md.push(`| Excel Ensayo Lote | ${out.concordancia.lote.controles} | ${out.concordancia.lote.coincide} | ${out.concordancia.lote.difiere} | ${out.concordancia.lote.pendiente} |`, '');
for (const d of explicadas.diferencias) md.push(`- **Difiere (explicada)** · ${d.libro} · \`${d.id}\`: ${d.causa} Decisión pendiente: ${d.decision_pendiente}`);
md.push('', `Activo priorizado: **${PILOT.equipo} · ${PILOT.modo}** · OT ${PILOT.ot} · FMECA ${out.activoPriorizado.fmeca.join(' y ')}.`, '');
for (const sec of SECCIONES) {
  md.push(`## ${sec.titulo}`, '');
  const cs = cifras.filter((c) => c.seccion === sec.titulo);
  const c0 = cs[0];
  md.push(`Período: ${c0.periodo} · Fuente: ${c0.fuente.motor} · ${c0.fuente.archivos}`, '');
  md.push('| Cifra | Unidad | Población | Base · plataforma | Base · Excel | Base + lote · plataforma | Base + lote · Excel | Resultado |', '|---|---|---|---:|---:|---:|---:|---|');
  for (const c of cs) {
    const res = [c.base.estado, c.lote.estado].filter((e) => e !== 'No aplica' && e !== 'Sin control en el libro');
    md.push(`| ${c.prueba} | ${c.unidad} | ${c.poblacion} | ${show(c.base.plataforma)} | ${show(c.base.excel)} | ${show(c.lote.plataforma)} | ${show(c.lote.excel)} | ${[...new Set(res)].join(' / ') || '—'}${c.nota ? ' ¹' : ''} |`);
  }
  md.push('');
}
md.push('¹ Diferencia explicada: ver «Resumen de concordancia».', '');
md.push('## Matriz · escenarios sin control en el libro', '', 'El Excel aplica la matriz a dos escenarios (arriba). Estos valores son de la plataforma, sin referencia Excel.', '', '| Equipo | Modo | A/B/C | Eventos 2025 | Frecuencia | Severidad máx. | Riesgo | Clase | Escalar |', '|---|---|---|---:|---:|---:|---:|---|---|');
for (const s of otrosEscenarios) md.push(`| ${s.equipo} | ${s.modo} | ${s.abc} | ${show(s.eventos)} | ${show(s.frecuencia)} | ${show(s.severidad)} | ${show(s.riesgo)} | ${show(s.clase)} | ${s.escalamiento ? 'Sí' : 'No'} |`);
md.push('', '## Rutas RCM II (Diagrama_RCM_II.pdf)', '');
for (const r of rutas) md.push(`- **${r.id} · ${r.modo}**: ${r.respuestasHSEO} Rama ${r.rama}. Ruta: ${r.rutaDiagrama}. Salida: ${r.politicaDiagrama}. Conformidad con el diagrama: ${r.problemasConElDiagrama.length ? r.problemasConElDiagrama.join(' ') : 'válida'}. Tarea: ${r.tarea} Intervalo: ${r.intervalo} OT: ${r.ot ?? '—'}.`);
md.push('', '## Lote 07', '', `Filas del lote: ${out.lote.filasLote}. Reaplicar: primera vez ${out.lote.reaplicar.primeraVez ? 'agrega' : 'no agrega'}, segunda vez ${out.lote.reaplicar.segundaVez ? 'agrega' : 'no agrega'} (huellas registradas: ${out.lote.reaplicar.huellas}).`, '', '| Archivo · fila | OT | Aviso | Equipo | Efecto | Detalle |', '|---|---|---|---|---|---|');
for (const e of efectos) md.push(`| ${e.archivo} · ${e.fila} | ${e.ot} | ${e.aviso} | ${e.equipo} | ${e.efecto} | ${e.detalle} |`);
md.push('', '## Seguimiento (Excel del grupo)', '');
for (const s of out.seguimientoExcel) md.push(`- ${s.indicador}: línea base ${show(s.lineaBase as Valor)}, meta ${show(s.meta as Valor)} ${s.unidad}; responsable según Excel: ${s.responsable}; plazo: ${s.plazo} (${s.origen}).`);
md.push('');

mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, '00_cifras_verificadas.json'), JSON.stringify(out, null, 1) + '\n');
writeFileSync(resolve(OUT, '00_cifras_verificadas.md'), md.join('\n'));
const dif = cifras.filter((c) => c.base.estado === 'Difiere' || c.lote.estado === 'Difiere');
const pen = cifras.filter((c) => c.base.plataforma === 'PENDIENTE' || c.lote.plataforma === 'PENDIENTE' || c.base.estado === 'Pendiente' || c.lote.estado === 'Pendiente');
console.log(`cifras ${cifras.length} · Base ${JSON.stringify(out.concordancia.base)} · Lote ${JSON.stringify(out.concordancia.lote)}`);
console.log('difieren:', dif.map((c) => `${c.id} (${c.base.estado}/${c.lote.estado})${c.nota ? ' [explicada]' : ''}`));
console.log('pendientes:', pen.map((c) => c.id));
console.log('lote:', JSON.stringify(out.lote.reaplicar), efectos.map((e) => e.efecto));
