import { useMemo, useState } from 'react';
import { CircleCheck, CircleX, Clock } from 'lucide-react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, Seg, type BadgeVariant } from '../ui';
import { computeView, type Engine } from '../../core/engine';
import { NO_FILTERS } from '../../core/cohort';
import type { Estado, RefValue } from '../../core/validation';
import { PILOT } from '../../core/caseDecisions';
import { value } from '../../core/values';
import type { HistRecord } from '../../core/history';
import type { Ref } from '../../core/attachments';
import { RecordsTable } from '../RecordsTable';
import { fmtExact } from '../../core/format';
import { integrantesVisibles } from '../../config/equipo';
import { BOOKS, CONTROLES_CLAVE, computeConcordance, type ConcRow } from '../concordance';

const VARIANT: Record<Estado, BadgeVariant> = { Coincide: 'coincide', Difiere: 'difiere', Pendiente: 'pendiente' };

const show = (x: RefValue | null | undefined) =>
  Array.isArray(x) ? `${x.length} elementos` : typeof x === 'number' ? fmtExact(x) : x === null || x === undefined ? '—' : String(x);
const cellValue = (x: RefValue | null | undefined) => (typeof x === 'string' && x.length > 24 ? <span className="cell-text">{x}</span> : show(x));

type Row = ConcRow;

/** Registros de origen que respaldan cada control (solo interfaz; el cálculo está en el motor). */
function evidence(id: string, e: Engine): { hist?: HistRecord[]; refs?: Ref[]; note?: string } {
  const q = e.quality;
  const c = e.cohort;
  if (!q || !c) return { note: 'Sin historial cargado.' };
  const after = (s: string) => s.slice(s.indexOf(':') + 1, s.lastIndexOf('.'));
  if (id === 'cal.recibidas') return { hist: q.records };
  if (id === 'cal.duplicados') return q.duplicates ? { hist: q.exclusions.filter((x) => x.reason === 'Duplicado exacto').map((x) => x.rec) } : { note: 'Sin duplicados exactos en esta versión.' };
  if (id === 'cal.fin_invertido' || id === 'claves.exclusiones') return { hist: q.exclusions.filter((x) => x.reason === 'Fin anterior al inicio').map((x) => x.rec) };
  if (['cal.tratadas', 'cal.ot_unicas', 'cal.avisos_unicos'].includes(id)) return { hist: q.treated };
  if (id.startsWith('cal.det_mayor')) return { hist: q.observations.filter((o) => o.type.startsWith('Detención')).map((o) => o.rec) };
  if (id === 'cal.fin_igual') return { hist: q.observations.filter((o) => o.type === 'Inicio y fin iguales').map((o) => o.rec) };
  if (id === 'cal.fin_vacio') return { hist: q.observations.filter((o) => o.type === 'Sin fecha de fin').map((o) => o.rec) };
  if (id === 'coh.pendientes' || id === 'claves.pendientes') return { hist: c.pending };
  if (id === 'coh.candidatas') return { hist: c.candidates };
  if (id.startsWith('modo:')) return { hist: c.closed.filter((r) => r.modo === after(id)) };
  if (id.startsWith('mes:')) return { hist: c.closed.filter((r) => new Date(value(r.creacion)!).toISOString().slice(0, 7) === after(id)) };
  if (/^(coh|tab|ma|claves\.cohorte)/.test(id)) return { hist: c.closed };
  const pumps = computeView(e, { ...NO_FILTERS, familia: 'Bomba centrífuga' })?.cohort.closed ?? [];
  if (id.startsWith('bomba:')) return { hist: pumps.filter((r) => r.modo === after(id)) };
  if (id.startsWith('meq:')) {
    const [m, eq] = after(id).split('|');
    return { hist: pumps.filter((r) => r.modo === m && r.equipo === eq) };
  }
  if (id.startsWith('bo.')) return { hist: pumps };
  if (id.startsWith('piloto:')) {
    const p = e.pilots.find((x) => x.equipo === after(id));
    return p ? { refs: [...p.eventRefs, ...p.operationRefs] } : {};
  }
  if (id.startsWith('esc:')) {
    const s = e.scenarios.find((x) => x.equipo === after(id));
    return s ? { refs: [s.assetRef, ...s.eventRefs] } : {};
  }
  if (id.startsWith('eco:') || id.startsWith('seg.')) {
    const k = id.startsWith('eco:') ? id.slice(4, id.indexOf('.')) : `${PILOT.equipo}|${PILOT.modo}`;
    const ec = e.economics.find((x) => `${x.treatment.equipo}|${x.treatment.modo}` === k);
    return ec ? { hist: ec.base.records, refs: [ec.treatment.ref] } : {};
  }
  if (/^(bl:|ot:|cot:)/.test(id) && e.orders) return { refs: [...e.orders.map((o) => o.ref), ...(e.capacity?.map((x) => x.ref) ?? [])] };
  if (id.startsWith('lote:')) return { hist: e.loteRecords };
  if (id.startsWith('tipo:') || id === 'mezcla.ot') return { note: 'Base tratada · Estado CERRADA · creación y fin en 2025 (resumen por tipo en Indicadores).' };
  if (id.startsWith('rcm:')) return { note: 'Respuestas Sí/No de Decision_RCM recorridas en Diagrama_RCM_II.pdf: la plataforma fija rama, códigos y salida con el diagrama y las compara con lo escrito en el Excel. No proviene de registros del CMMS.' };
  return { note: 'Sin registros enlazados para este control.' };
}

export function Validacion({ ctx }: { ctx: Ctx }) {
  const { project } = ctx;
  const [ver, setVer] = useState<'todas' | 'Base' | 'Base + lote 07'>('todas');
  const [res, setRes] = useState<'todas' | Estado>('todas');
  const [grupo, setGrupo] = useState('todos');
  const fuente = project.sources.some((s) => s.kind === 'usuario') ? 'CSV del usuario' : 'datos del caso docente';
  const { rows, engines } = useMemo(() => computeConcordance(project), [project.sources, project.schedule]); // eslint-disable-line react-hooks/exhaustive-deps
  const grupos = [...new Set(rows.map((r) => r.grupo))];
  const shown = rows.filter((r) => (ver === 'todas' || r.version === ver) && (res === 'todas' || r.estado === res) && (grupo === 'todos' || r.grupo === grupo));
  const count = (e: Estado) => rows.filter((r) => r.estado === e).length;
  const diffs = rows.filter((r) => r.estado !== 'Coincide');

  return (
    <div className="stack">
      <ControlesClave rows={rows} />

      <Card title="Concordancia con los libros Excel del grupo" scope={`Valor Excel: valores guardados en ${BOOKS.map((b) => b.book.libro).join(' y ')} · valor plataforma: motor sobre ${fuente}`}>
        <div className="grid three summary-cards" role="group" aria-label="Resumen de la concordancia; cada tarjeta filtra la tabla">
          {(['Coincide', 'Difiere', 'Pendiente'] as Estado[]).map((e) => {
            const Icon = e === 'Coincide' ? CircleCheck : e === 'Difiere' ? CircleX : Clock;
            return (
              <button key={e} type="button" className={`sumcard sum-${VARIANT[e]} ${res === e ? 'active' : ''}`} onClick={() => setRes(res === e ? 'todas' : e)} aria-pressed={res === e} aria-label={`${e}: ${count(e)} de ${rows.length} controles. Filtrar tabla`}>
                <Icon size={22} aria-hidden="true" />
                <span className="sum-n tab">{count(e)}</span>
                <span className="sum-l">
                  {e}
                  <span className="muted small"> de {rows.length} controles</span>
                </span>
              </button>
            );
          })}
        </div>
        <details className="detalle-conc">
          <summary>Detalle completo: {rows.length} controles (Base {rows.filter((r) => r.version === 'Base').length} · Base + lote {rows.filter((r) => r.version !== 'Base').length}), con evidencia por control</summary>
        {diffs.length > 0 && (
          <Note tone={diffs.every((d) => d.explicada) ? 'pend' : 'crit'}>
            <strong>Diferencias reales ({diffs.length}).</strong>
            <ul className="plain">
              {diffs.map((d) => (
                <li key={d.key}>
                  {d.etiqueta} · {d.prueba} ({d.hoja}!{d.celda}): {d.detalle}{' '}
                  {d.explicada ? (
                    <>
                      Causa (P09): {d.explicada.causa} Pendiente: {d.explicada.decision_pendiente}
                    </>
                  ) : (
                    'Sin explicación registrada: investigar con P09.'
                  )}
                </li>
              ))}
            </ul>
          </Note>
        )}
        <DataTable
          tall
          searchable
          limit={200}
          rows={shown}
          rowKey={(r) => r.key}
          file="concordancia_excel_plataforma.csv"
          caption="Tabla de concordancia"
          expandLabel="Ver evidencia"
          expandName={(r) => r.prueba}
          toolbar={
            <>
              <Seg label="Resultado" value={res} onChange={setRes} options={[{ id: 'todas', label: 'Todas' }, { id: 'Coincide', label: 'Coincide' }, { id: 'Difiere', label: 'Difiere' }, { id: 'Pendiente', label: 'Pendiente' }]} />
              <Seg label="Versión" value={ver} onChange={setVer} options={[{ id: 'todas', label: 'Todas' }, { id: 'Base', label: 'Excel Base' }, { id: 'Base + lote 07', label: 'Excel Ensayo Lote' }]} />
              <label className="small muted">
                Grupo{' '}
                <select value={grupo} onChange={(e) => setGrupo(e.target.value)}>
                  <option value="todos">Todos</option>
                  {grupos.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
            </>
          }
          expand={(r) => <Evidence row={r} engine={engines[r.version]} />}
          cols={[
            { key: 'e', label: 'Resultado', nowrap: true, render: (r) => <Badge variant={VARIANT[r.estado]}>{r.explicada ? 'Difiere · explicada' : undefined}</Badge>, csv: (r) => (r.explicada ? `${r.estado} (explicada)` : r.estado) },
            { key: 'p', label: 'Prueba', minWidth: 220, render: (r) => r.prueba },
            { key: 'x', label: 'Valor Excel', num: true, render: (r) => cellValue(r.valor), csv: (r) => (Array.isArray(r.valor) ? r.valor.join(' | ') : r.valor) },
            { key: 'c', label: 'Valor plataforma', num: true, render: (r) => cellValue(r.calculado), csv: (r) => (Array.isArray(r.calculado) ? r.calculado.join(' | ') : r.calculado) },
            { key: 'd', label: 'Diferencia', num: true, render: (r) => (r.diferencia === null ? '—' : r.diferencia === 0 ? '0' : r.diferencia.toExponential(2).replace('.', ',')), csv: (r) => r.diferencia },
            { key: 't', label: 'Tolerancia', num: true, render: (r) => (r.tolerancia === 0 ? 'Exacta' : r.tolerancia === 1 ? '1 CLP' : r.tolerancia.toExponential(0).replace('.', ',')), csv: (r) => r.tolerancia },
            { key: 'f', label: 'Libro', nowrap: true, render: (r) => <span className="chip neutral" title={r.libro}>{r.etiqueta}</span>, csv: (r) => `${r.etiqueta} · ${r.libro}` },
            { key: 'g', label: 'Grupo', nowrap: true, render: (r) => r.grupo },
            { key: 'u', label: 'Unidad', nowrap: true, render: (r) => r.unidad },
            { key: 'fi', label: 'Población', minWidth: 200, render: (r) => r.poblacion },
            { key: 'h', label: 'Hoja y celda', nowrap: true, render: (r) => <code>{`${r.hoja}!${r.celda}`}</code>, csv: (r) => `${r.hoja}!${r.celda}` },
            { key: 'ev', label: 'Evidencia', minWidth: 220, render: (r) => r.detalle },
          ]}
        />
        </details>
        <p className="muted small" style={{ marginTop: 8 }}>
          Tolerancias: igualdad exacta en conteos, claves, listas y textos; 0,000001 en horas, cortes, tasas y fracciones; 1 CLP en montos. Los valores Excel viven solo en <code>tests/reference/*.json</code> y no alimentan ningún
          indicador. Regenerarlos: <code>npm run ref:extract</code>.
        </p>
      </Card>

      <Aportes />
      <RegistroIA ctx={ctx} />

      <Card title="Pruebas automáticas" scope="Vitest · se ejecutan con npm test, fuera del navegador">
        <DataTable
          rows={[
            ['tests/excel.test.ts', 'Cada control de los dos libros Excel del grupo contra el motor; las diferencias deben estar explicadas y seguir siendo de la misma causa'],
            ['tests/guia.test.ts', 'Controles de la guía (P08) y del enunciado: base, base + lote, pilotos, bombas, programa y economía'],
            ['tests/importacion.test.ts', 'BOM, comillas, apóstrofe inicial, identificadores como texto, fechas sin zona horaria, vacío vs cero, duplicados, cronología, detención > duración'],
            ['tests/motor.test.ts', 'Filtros, filtro sin resultados, avisos distintos y modos incompatibles, acumulados, «Otros», empates, igualdad con el corte, denominadores cero, eventos abiertos, fuentes faltantes, lote idempotente'],
            ['tests/planificacion.test.ts', 'Programa propuesto, superposición TF-01 + TF-02, concurrencia por intervalos, preparación, plazo, turno y duración continua'],
            ['tests/proyecto.test.ts', 'Exportar y reabrir JSON con fuentes, decisiones, supuestos (cero y vacío), filtros, programa y lote; esquema inválido; otro caso'],
          ]}
          rowKey={(r) => r[0]}
          caption="Pruebas"
          cols={[
            { key: 'a', label: 'Archivo', nowrap: true, render: (r) => <code>{r[0]}</code>, csv: (r) => r[0] },
            { key: 'b', label: 'Cubre', minWidth: 360, render: (r) => r[1] },
          ]}
        />
        <p className="muted small" style={{ marginTop: 8 }}>
          El resultado de cada ejecución se informa en la terminal; esta vista no declara aprobadas pruebas que no se ejecutaron aquí.
        </p>
      </Card>
    </div>
  );
}

function Evidence({ row, engine }: { row: Row; engine: Engine }) {
  const ev = evidence(row.id, engine);
  const list = (v: RefValue | null) => (Array.isArray(v) ? v.join(', ') : show(v));
  return (
    <>
      <dl className="fact">
        <dt>Prueba</dt>
        <dd>{row.prueba}</dd>
        <dt>Libro y celda</dt>
        <dd>
          {row.etiqueta} · <code>{row.libro}</code> · <code>{`${row.hoja}!${row.celda}`}</code>
        </dd>
        <dt>Población</dt>
        <dd>{row.poblacion}</dd>
        <dt>Excel</dt>
        <dd className="small">{list(row.valor)}</dd>
        <dt>Plataforma</dt>
        <dd className="small">{list(row.calculado)}</dd>
        <dt>Comparación</dt>
        <dd>{row.detalle}</dd>
        {row.explicada && (
          <>
            <dt>Causa (P09)</dt>
            <dd>
              {row.explicada.causa} <strong>Primera etapa que difiere:</strong> {row.explicada.primera_etapa} <strong>Decisión pendiente:</strong> {row.explicada.decision_pendiente}
            </dd>
          </>
        )}
      </dl>
      {ev.note && <p className="muted small">{ev.note}</p>}
      {ev.hist && ev.hist.length > 0 && <RecordsTable recs={ev.hist} file={`evidencia_${row.id.replace(/[^\w.-]+/g, '_')}.csv`} />}
      {ev.refs && ev.refs.length > 0 && (
        <DataTable
          rows={ev.refs}
          rowKey={(r, i) => `${r.id}-${i}`}
          file={`evidencia_${row.id.replace(/[^\w.-]+/g, '_')}_adjuntos.csv`}
          caption="Registros de adjuntos"
          cols={[
            { key: 'f', label: 'Archivo', nowrap: true, render: (r) => r.file },
            { key: 'r', label: 'Fila', num: true, render: (r) => r.row },
          ]}
        />
      )}
    </>
  );
}

/** Resumen con los 25 controles clave del Enunciado; el detalle completo queda en la sección expandible. */
function ControlesClave({ rows }: { rows: Row[] }) {
  const base = new Map(rows.filter((r) => r.version === 'Base').map((r) => [r.id, r]));
  const lote = new Map(rows.filter((r) => r.version !== 'Base').map((r) => [r.id, r]));
  const filas = CONTROLES_CLAVE.map((c) => ({ ...c, b: base.get(c.id), l: lote.get(c.id) })).filter((x) => x.b);
  const ok = filas.filter((x) => x.b!.estado === 'Coincide').length;
  return (
    <Card title="Controles clave del Enunciado" scope={`${filas.length} controles · mismo filtro, población y unidad · Excel Base y, cuando existe, Excel Ensayo Lote · ${ok} de ${filas.length} coinciden en la base`}>
      <DataTable
        rows={filas}
        rowKey={(x) => x.id}
        file="controles_clave_enunciado.csv"
        caption="Tabla de controles clave"
        cols={[
          { key: 'c', label: 'Control', minWidth: 220, render: (x) => x.control },
          { key: 'u', label: 'Unidad', nowrap: true, render: (x) => x.b!.unidad },
          { key: 'x', label: 'Excel', num: true, render: (x) => cellValue(x.b!.valor), csv: (x) => (Array.isArray(x.b!.valor) ? x.b!.valor.join(' | ') : x.b!.valor) },
          { key: 'p', label: 'Plataforma', num: true, render: (x) => cellValue(x.b!.calculado), csv: (x) => (Array.isArray(x.b!.calculado) ? x.b!.calculado.join(' | ') : x.b!.calculado) },
          { key: 't', label: 'Tolerancia', nowrap: true, render: (x) => (x.b!.tolerancia === 0 ? 'Exacta' : x.b!.tolerancia === 1 ? '1 CLP' : '0,000001'), csv: (x) => x.b!.tolerancia },
          { key: 'r', label: 'Base', nowrap: true, render: (x) => <Badge variant={VARIANT[x.b!.estado]} />, csv: (x) => x.b!.estado },
          { key: 'l', label: 'Base + lote', nowrap: true, render: (x) => (x.l ? <span title={`Excel ${show(x.l.valor)} · plataforma ${show(x.l.calculado)}`}><Badge variant={VARIANT[x.l.estado]} /></span> : <span className="muted small">Sin control en el libro</span>), csv: (x) => (x.l ? `${x.l.estado} (${show(x.l.calculado)})` : 'Sin control') },
          { key: 'h', label: 'Hoja y celda', nowrap: true, render: (x) => <code>{`${x.b!.hoja}!${x.b!.celda}`}</code>, csv: (x) => `${x.b!.hoja}!${x.b!.celda}` },
        ]}
      />
    </Card>
  );
}

/** Integrantes con su rol o módulo (src/config/equipo.ts) para la tabla de aportes (P11) y el responsable del registro de IA. */
function Aportes() {
  const team = integrantesVisibles();
  return (
    <Card title="Integrantes y aportes" scope="src/config/equipo.ts · rol o módulo de cada integrante para la tabla de aportes (P11) y Validacion_IA">
      <DataTable
        rows={team}
        rowKey={(p) => p.nombre}
        file="integrantes_aportes.csv"
        caption="Tabla de integrantes y aportes"
        cols={[
          { key: 'n', label: 'Integrante', nowrap: true, render: (p) => p.nombre },
          { key: 'r', label: 'Rol o módulo', minWidth: 240, render: (p) => (p.rol?.trim() ? p.rol : <span className="muted">Por asignar</span>), csv: (p) => p.rol?.trim() || 'Por asignar' },
        ]}
      />
    </Card>
  );
}

/** Registro de uso de IA del proyecto (se edita en «Guía y evidencias» y se guarda en el JSON). */
function RegistroIA({ ctx }: { ctx: Ctx }) {
  const reg = ctx.project.registroIA;
  return (
    <Card
      title="Registro de uso de IA"
      scope={`Guía P09 · ${reg.length} interacciones del proyecto · herramienta, objetivo, prompt, propuesta, comprobación, decisión, evidencia y responsable`}
      actions={
        <button className="btn" type="button" onClick={() => ctx.go('guia')}>
          Editar en Guía y evidencias
        </button>
      }
    >
      <DataTable
        rows={reg}
        rowKey={(_, i) => String(i)}
        file="registro_ia.csv"
        caption="Registro de IA"
        cols={[
          { key: 'h', label: 'Herramienta y fecha', minWidth: 160, render: (r) => r.herramienta },
          { key: 'o', label: 'Objetivo', minWidth: 200, render: (r) => r.objetivo },
          { key: 'p', label: 'Prompt y contexto', minWidth: 260, render: (r) => r.prompt },
          { key: 'pr', label: 'Propuesta', minWidth: 240, render: (r) => r.propuesta },
          { key: 'c', label: 'Comprobación', minWidth: 240, render: (r) => r.comprobacion },
          { key: 'd', label: 'Decisión del equipo', minWidth: 220, render: (r) => r.decision },
          { key: 'e', label: 'Evidencia', minWidth: 200, render: (r) => r.evidencia },
          { key: 'r', label: 'Responsable', nowrap: true, render: (r) => r.responsable || <Badge variant="pendiente">[PENDIENTE: nombre]</Badge>, csv: (r) => r.responsable || '[PENDIENTE: nombre]' },
        ]}
      />
    </Card>
  );
}
