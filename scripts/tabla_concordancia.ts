// E2 · Tabla de concordancia plataforma ↔ Excel para Base y Base + lote 07.
// Usa los mismos controles y la misma comparación que la vista Validación y las pruebas (tests/excel.test.ts).
// Escribe entregables/03_Validacion/Tabla_concordancia.csv y, si se pasa una ruta, el HTML para el PDF.
// Uso: npx vite-node scripts/tabla_concordancia.ts [ruta_html]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { computeEngine, type Sources } from '../src/core/engine';
import { concordance, platformMap, type DecisionTexts, type RefBook, type RefValue, type ConcordanceRow } from '../src/core/validation';
import { SOURCES, type LoadedSource } from '../src/core/sources';
import { SCHEDULE_DEFAULT, RCM_ROUTES, PILOT } from '../src/core/caseDecisions';
import base from '../tests/reference/excel_base.json';
import lote from '../tests/reference/excel_lote.json';
import explicadas from '../tests/reference/diferencias_explicadas.json';
import { IDENTIFICACION, integrantesVisibles } from '../src/config/equipo';

const ROOT = resolve(__dirname, '..');
const OUT = resolve(ROOT, 'entregables/03_Validacion');
const sources: Sources = {};
for (const s of SOURCES) sources[s.id] = { id: s.id, file: s.file, kind: 'vista_previa', text: readFileSync(resolve(ROOT, 'public/data/vista_previa_excel', s.file), 'utf8') } as LoadedSource;
const texts: DecisionTexts = {
  activo: { equipo: PILOT.equipo, modo: PILOT.modo },
  rcm: Object.fromEntries(RCM_ROUTES.map((r) => [r.id, { hseo: r.hseo, consecuencia: r.consecuencia, ruta: r.ruta, politica: r.politica }])),
};

/** Lo que el Enunciado pide como mínimo en la prueba contra Excel. */
function minimo(id: string): string {
  if (id === 'cal.tratadas') return 'Registros aceptados';
  if (id === 'cal.avisos_unicos' || id === 'coh.avisos') return 'Avisos únicos';
  if (id === 'coh.detencion') return 'Detención';
  if (id === 'coh.costo') return 'Costo';
  if (/^piloto:.*\.tasa$/.test(id)) return 'Tasa de fallas';
  if (/^piloto:.*\.disp$/.test(id)) return 'Disponibilidad';
  if (/^bl:.*\.listo$/.test(id)) return 'Backlog listo';
  if (/^(ma|bo)\.cut[ND]$/.test(id)) return 'Cortes del Jack Knife';
  if (/^ma\.lider\./.test(id)) return 'Primer modo de cada Pareto';
  if (/^rcm:.*\.(ruta|rama)$/.test(id)) return 'Ruta RCM';
  if (/^rcm:.*\.politica$/.test(id)) return 'Decisión RCM';
  return '';
}

const fmt = (v: RefValue | null | undefined): string =>
  v === null || v === undefined ? '' : Array.isArray(v) ? v.join(' | ') : typeof v === 'number' ? String(v) : v;
const tol = (r: ConcordanceRow) => (r.tipo === 'numero' ? (r.tolerancia === 0 ? 'Exacta (0)' : r.tolerancia.toLocaleString('es-CL', { maximumFractionDigits: 6 })) : r.tipo === 'texto' ? 'Texto exacto' : 'Conjunto/orden exacto');

const rows: (ConcordanceRow & { minimo: string; causa: string })[] = [];
for (const [book, withLote] of [[base, false], [lote, true]] as [RefBook, boolean][]) {
  const e = computeEngine(sources, withLote);
  for (const r of concordance(book, platformMap(e, SCHEDULE_DEFAULT, texts))) {
    const ex = explicadas.diferencias.find((d) => d.id === r.id && d.libro === r.libro);
    rows.push({ ...r, minimo: minimo(r.id), causa: ex ? `${ex.causa} Primera etapa que difiere: ${ex.primera_etapa}. Decisión pendiente: ${ex.decision_pendiente}` : '' });
  }
}

const head = ['Control', 'Prueba', 'Mínimo del Enunciado', 'Versión de fuente', 'Libro', 'Población / filtro', 'Unidad', 'Valor Excel', 'Valor plataforma', 'Diferencia', 'Tolerancia', 'Evidencia (hoja!celda)', 'Resultado', 'Causa de la diferencia'];
const q = (v: string) => (/[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const csv = [head, ...rows.map((r) => [r.id, r.prueba, r.minimo, r.version, r.libro, r.poblacion, r.unidad, fmt(r.valor), fmt(r.calculado), r.diferencia === null ? '' : String(r.diferencia === 0 ? 0 : r.diferencia), tol(r), `${r.hoja}!${r.celda}`, r.estado, r.causa])]
  .map((l) => l.map((c) => q(String(c))).join(','))
  .join('\n');
mkdirSync(OUT, { recursive: true });
writeFileSync(resolve(OUT, 'Tabla_concordancia.csv'), '﻿' + csv + '\n');

const cnt = (v: string, e: string) => rows.filter((r) => r.version === v && r.estado === e).length;
const total = (v: string) => rows.filter((r) => r.version === v).length;
console.log(`filas ${rows.length} · Base ${cnt('Base', 'Coincide')}/${total('Base')} · Lote ${cnt('Base + lote 07', 'Coincide')}/${total('Base + lote 07')}`);
console.log('mínimos:', [...new Set(rows.filter((r) => r.minimo).map((r) => r.minimo))].join(', '));

const html = process.argv[2];
if (html) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nf = (v: RefValue | null | undefined) => (typeof v === 'number' ? v.toLocaleString('es-CL', { maximumFractionDigits: 6 }) : Array.isArray(v) ? (v.length > 4 ? `${v.length} elementos` : v.join(', ')) : v === null || v === undefined ? '—' : v);
  const tr = (r: (typeof rows)[number]) =>
    `<tr class="${r.estado === 'Coincide' ? '' : 'dif'}"><td>${r.version === 'Base' ? 'Base' : 'Base + lote'}</td><td>${esc(r.prueba)}${r.minimo ? ` <b class="min">${esc(r.minimo)}</b>` : ''}</td><td>${esc(r.poblacion)}</td><td>${esc(r.unidad)}</td><td class="n">${esc(String(nf(r.valor)))}</td><td class="n">${esc(String(nf(r.calculado)))}</td><td class="n">${r.diferencia === null ? '—' : esc(String(nf(Math.abs(r.diferencia) < 5e-7 ? 0 : r.diferencia)))}</td><td>${esc(tol(r))}</td><td>${esc(`${r.hoja}!${r.celda}`)}</td><td>${r.estado}</td></tr>${r.causa ? `<tr class="dif"><td colspan="10"><b>Causa:</b> ${esc(r.causa)}</td></tr>` : ''}`;
  const tabla = (titulo: string, rs: typeof rows) =>
    `<h2>${esc(titulo)}</h2><table><thead><tr><th>Versión</th><th>Prueba</th><th>Población / filtro</th><th>Unidad</th><th>Valor Excel</th><th>Valor plataforma</th><th>Diferencia</th><th>Tolerancia</th><th>Evidencia</th><th>Resultado</th></tr></thead><tbody>${rs.map(tr).join('')}</tbody></table>`;
  const min = rows.filter((r) => r.minimo);
  const doc = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tabla de concordancia</title><style>
@page{size:A4 landscape;margin:12mm}body{font-family:Inter,Arial,sans-serif;font-size:9pt;color:#1b2733}h1{font-size:16pt;color:#00609A;margin:0}h2{font-size:12pt;color:#00609A;margin:14px 0 6px;break-after:avoid}
.meta{color:#4a5a6a;margin:4px 0 10px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #c9d3dd;padding:3px 5px;vertical-align:top;word-wrap:break-word}th{background:#e6f0f7;text-align:left}thead{display:table-header-group}tr{break-inside:avoid}
td.n{text-align:right;font-variant-numeric:tabular-nums}tr.dif td{background:#fdecee}.min{font-size:7.5pt;color:#00609A;font-weight:600}.res td{font-size:10pt}.res th{width:auto!important}
th:nth-child(1){width:7%}th:nth-child(2){width:20%}th:nth-child(3){width:15%}th:nth-child(4){width:7%}th:nth-child(5),th:nth-child(6){width:12%}th:nth-child(7){width:6%}th:nth-child(8){width:7%}th:nth-child(9){width:8%}th:nth-child(10){width:6%}
</style></head><body>
<h1>Tabla de concordancia plataforma ↔ Excel</h1>
<div class="meta">${esc(IDENTIFICACION)} · Integrantes: ${esc(integrantesVisibles().map((p) => p.nombre).join(', '))}<br>Valor Excel: valores guardados en ${esc(base.libro)} (Base) y ${esc(lote.libro)} (Base + lote 07). Valor plataforma: motor de https://lucianosepda.github.io/gestion-activos-cmms/ sobre los datos del caso docente, con el mismo filtro, población y unidad. Se compara antes de formatear. Tolerancias: exacta en conteos, claves, listas y textos; 0,000001 en horas, cortes, tasas y fracciones; 1 CLP en montos. CSV completo: Tabla_concordancia.csv.</div>
<table class="res"><thead><tr><th>Versión</th><th>Controles</th><th>Coincide</th><th>Difiere</th><th>Pendiente</th></tr></thead><tbody>
${['Base', 'Base + lote 07'].map((v) => `<tr><td>${v}</td><td class="n">${total(v)}</td><td class="n">${cnt(v, 'Coincide')}</td><td class="n">${cnt(v, 'Difiere')}</td><td class="n">${cnt(v, 'Pendiente')}</td></tr>`).join('')}</tbody></table>
${tabla('1 · Controles mínimos del Enunciado (Base y Base + lote 07)', min)}
${tabla('2 · Todas las diferencias', rows.filter((r) => r.estado !== 'Coincide'))}
${tabla('3 · Base · todos los controles', rows.filter((r) => r.version === 'Base'))}
${tabla('4 · Base + lote 07 · todos los controles', rows.filter((r) => r.version !== 'Base'))}
</body></html>`;
  writeFileSync(html, doc);
}
