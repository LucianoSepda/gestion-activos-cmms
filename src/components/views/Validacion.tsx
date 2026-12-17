import { useMemo, useState } from 'react';
import { CircleCheck, CircleX, Clock } from 'lucide-react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, Seg, type BadgeVariant } from '../ui';
import { computeEngine, computeView, type Engine, type Sources } from '../../core/engine';
import { NO_FILTERS } from '../../core/cohort';
import { PILOT } from '../../core/caseDecisions';
import type { HistRecord } from '../../core/history';
import type { Ref } from '../../core/attachments';
import type { ProjectState } from '../../core/project';
import { RecordsTable } from '../RecordsTable';
import { compare, platformValues, type ConcordanceRow, type Estado } from '../../core/validation';
import { REFERENCE } from '../../reference/excelReference';
import { fmtExact } from '../../core/format';

const VARIANT: Record<Estado, BadgeVariant> = { Coincide: 'coincide', Difiere: 'difiere', Pendiente: 'pendiente' };
const show = (x: unknown) => (typeof x === 'number' ? fmtExact(x) : x === null || x === undefined ? '—' : String(x));
/** Números sin corte; textos (rutas RCM, claves) con ajuste dentro de un ancho legible. */
const cellValue = (x: unknown) => (typeof x === 'string' && x.length > 24 ? <span className="cell-text">{x}</span> : show(x));

type Ver = 'todas' | 'Base' | 'Base + lote 07';
type Res = 'todas' | Estado;

/** Registros de origen que respaldan cada control (solo interfaz; el cálculo está en el motor). */
function evidence(id: string, e: Engine, schedule: ProjectState['schedule']): { hist?: HistRecord[]; refs?: Ref[]; note?: string } {
  const q = e.quality;
  const c = e.cohort;
  const pilot = e.pilots.find((p) => p.equipo === PILOT.equipo);
  const sc = e.scenarios.find((s) => s.equipo === PILOT.equipo && s.modo === PILOT.modo);
  const ec = e.economics.find((x) => x.treatment.equipo === PILOT.equipo && x.treatment.modo === PILOT.modo);
  if (!q || !c) return { note: 'Sin historial cargado.' };
  if (id === 'filas') return { hist: q.records };
  if (id === 'dup') return q.duplicates ? { hist: q.exclusions.filter((x) => x.reason === 'Duplicado exacto').map((x) => x.rec) } : { note: 'Sin duplicados exactos en esta versión.' };
  if (id === 'inv') return { hist: q.exclusions.filter((x) => x.reason === 'Fin anterior al inicio').map((x) => x.rec) };
  if (id === 'tratadas') return { hist: q.treated };
  if (['avisos', 'det', 'costo', 'modos', 'cutN', 'cutD', 'liderF', 'liderD', 'liderC'].includes(id)) return { hist: c.closed };
  if (id === 'pend') return { hist: c.pending };
  if (['bN', 'bQ', 'bD', 'bcutN', 'bcutD'].includes(id)) return { hist: computeView(e, { ...NO_FILTERS, familia: 'Bomba centrífuga' })?.cohort.closed ?? [] };
  if (['pEv', 'pTasa', 'pMtbf'].includes(id) && pilot) return { refs: [...pilot.eventRefs, ...pilot.operationRefs] };
  if (['pMarcha', 'pDisp'].includes(id) && pilot) return { refs: pilot.operationRefs };
  if (['pEvCav', 'pRiesgo', 'pClase'].includes(id) && sc) return { refs: [sc.assetRef, ...sc.eventRefs] };
  if (['pAvCav', 'H0', 'C0', 'H1', 'benef'].includes(id) && ec) return { hist: ec.base.records, refs: [ec.treatment.ref] };
  if (/^(cap|pend|list|bl)[MEI]$|^prog|^dif$|^ret$/.test(id) && e.orders) {
    const cap = e.capacity?.map((x) => x.ref) ?? [];
    return { refs: [...e.orders.map((o) => o.ref), ...cap], note: id.startsWith('prog') || id === 'dif' || id === 'ret' ? `Programa del proyecto: ${schedule.filter((s) => s.status === 'Programada').map((s) => s.ot).join(', ')} programadas.` : undefined };
  }
  if (id.startsWith('rcm')) return { note: 'Decisión del caso docente (Decision_RCM). No proviene de registros del CMMS.' };
  return { note: 'Sin registros enlazados para este control.' };
}

export function Validacion({ ctx }: { ctx: Ctx }) {
  const { project } = ctx;
  const [ver, setVer] = useState<Ver>('todas');
  const [res, setRes] = useState<Res>('todas');
  const srcMap: Sources = useMemo(() => Object.fromEntries(project.sources.map((s) => [s.id, s])), [project.sources]);
  const preview = project.sources.some((s) => s.kind === 'vista_previa');
  const fuente = preview ? 'Vista previa Excel' : project.sources.some((s) => s.kind === 'usuario') ? 'CSV del usuario' : 'CSV originales';
  const corto = preview ? 'Excel' : project.sources.some((s) => s.kind === 'usuario') ? 'Usuario' : 'CSV';

  const { rows, engines } = useMemo(() => {
    // Ambas versiones se calculan siempre desde las fuentes, con el programa del proyecto.
    const eb = computeEngine(srcMap, false);
    const el = computeEngine(srcMap, true);
    const vb = platformValues(eb, project.schedule);
    const vl = platformValues(el, project.schedule);
    return { rows: REFERENCE.map((r) => compare(r, (r.version === 'Base' ? vb : vl)[r.id], `${fuente} · ${r.version}`)), engines: { Base: eb, 'Base + lote 07': el } as Record<string, Engine> };
  }, [srcMap, project.schedule, fuente]);
  const shown = rows.filter((r) => (ver === 'todas' || r.version === ver) && (res === 'todas' || r.estado === res));
  const count = (e: Estado) => rows.filter((r) => r.estado === e).length;

  return (
    <div className="stack">
      <Card title="Concordancia con el libro de referencia" scope={`Valores calculados por el motor antes de formatear · fuentes: ${fuente}`}>
        <div className="grid three summary-cards" role="list" aria-label="Resumen de la concordancia">
          {(['Coincide', 'Difiere', 'Pendiente'] as Estado[]).map((e) => {
            const Icon = e === 'Coincide' ? CircleCheck : e === 'Difiere' ? CircleX : Clock;
            return (
              <button key={e} type="button" role="listitem" className={`sumcard sum-${VARIANT[e]} ${res === e ? 'active' : ''}`} onClick={() => setRes(res === e ? 'todas' : e)} aria-pressed={res === e} aria-label={`${e}: ${count(e)} de ${rows.length} controles. Filtrar tabla`}>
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
        {preview && (
          <Note tone="pend">
            <strong>Concordancia con CSV originales: Pendiente.</strong> Esta tabla compara cálculos hechos sobre la vista previa extraída del Excel. Repita la comparación copiando los ocho CSV de Adjuntos_CMMS en{' '}
            <code>public/data/</code>.
          </Note>
        )}
        <DataTable
          tall
          searchable
          rows={shown}
          rowKey={(r) => `${r.version}-${r.id}`}
          file="concordancia_excel_plataforma.csv"
          caption="Tabla de concordancia"
          expandLabel="Ver evidencia"
          expandName={(r) => r.prueba}
          toolbar={
            <>
              <Seg label="Resultado" value={res} onChange={setRes} options={[{ id: 'todas', label: 'Todas' }, { id: 'Coincide', label: 'Coincide' }, { id: 'Difiere', label: 'Difiere' }, { id: 'Pendiente', label: 'Pendiente' }]} />
              <Seg label="Versión" value={ver} onChange={setVer} options={[{ id: 'todas', label: 'Todas' }, { id: 'Base', label: 'Base' }, { id: 'Base + lote 07', label: 'Base + lote' }]} />
            </>
          }
          expand={(r) => <Evidence row={r} engine={engines[r.version]} schedule={project.schedule} />}
          cols={[
            { key: 'e', label: 'Resultado', nowrap: true, render: (r) => <Badge variant={VARIANT[r.estado]} />, csv: (r) => r.estado },
            { key: 'p', label: 'Prueba', minWidth: 200, render: (r) => r.prueba },
            { key: 'x', label: 'Valor Excel', num: true, render: (r) => cellValue(r.excel), csv: (r) => r.excel },
            { key: 'c', label: 'Valor plataforma', num: true, render: (r) => cellValue(r.calculado), csv: (r) => r.calculado },
            { key: 'd', label: 'Diferencia', num: true, render: (r) => (r.diferencia === null ? '—' : r.diferencia === 0 ? '0' : r.diferencia.toExponential(2).replace('.', ',')), csv: (r) => r.diferencia },
            { key: 't', label: 'Tolerancia', num: true, render: (r) => (r.tolerancia === 0 ? 'Exacta' : r.tolerancia.toExponential(0).replace('.', ',')), csv: (r) => r.tolerancia },
            {
              key: 'f',
              label: 'Fuente y versión',
              nowrap: true,
              render: (r) => (
                <span className="chip neutral" title={`${r.fuente} · filtro: ${r.filtro}`}>
                  {corto} · {r.version === 'Base' ? 'Base' : 'Base + lote'}
                </span>
              ),
              csv: (r) => r.fuente,
            },
            { key: 'u', label: 'Unidad', nowrap: true, render: (r) => r.unidad },
            { key: 'fi', label: 'Población / filtro', minWidth: 220, render: (r) => r.filtro },
            { key: 'h', label: 'Referencia', nowrap: true, render: (r) => <code>{r.hoja}</code>, csv: (r) => `${r.hoja} · ${r.evidencia}` },
          ]}
        />
        <p className="muted small" style={{ marginTop: 8 }}>
          Conteos, claves, decisiones y costos históricos enteros exigen igualdad exacta; horas, tasas y cortes usan tolerancia absoluta 0,000001. Los valores de referencia viven solo en <code>src/reference/excelReference.ts</code> y en las
          pruebas; ninguna tarjeta, gráfico o recomendación los usa.
        </p>
      </Card>

      <Card title="Pruebas automáticas" scope="Vitest · se ejecutan con npm test, fuera del navegador">
        <DataTable
          rows={[
            ['tests/concordancia.test.ts', 'Controles base y base + lote, pilotos, bombas, programa, economía y rutas RCM contra la referencia'],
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
          El resultado de cada ejecución se informa en la terminal; esta vista no declara aprobadas pruebas que no se ejecutaron aquí. Registro de uso de IA: <code>documentacion/Registro_IA.md</code>.
        </p>
      </Card>
    </div>
  );
}

function Evidence({ row, engine, schedule }: { row: ConcordanceRow; engine: Engine; schedule: ProjectState['schedule'] }) {
  const ev = evidence(row.id, engine, schedule);
  return (
    <>
      <dl className="fact">
        <dt>Prueba</dt>
        <dd>{row.prueba}</dd>
        <dt>Fuente y versión</dt>
        <dd>{row.fuente}</dd>
        <dt>Población / filtro</dt>
        <dd>{row.filtro}</dd>
        <dt>Valores exactos</dt>
        <dd className="tab">
          Excel {show(row.excel)} · plataforma {show(row.calculado)} · diferencia {row.diferencia === null ? '—' : String(row.diferencia).replace('.', ',')}
        </dd>
        <dt>Referencia Excel</dt>
        <dd>
          <code>{row.hoja}</code> · {row.evidencia}
        </dd>
      </dl>
      {ev.note && <p className="muted small">{ev.note}</p>}
      {ev.hist && ev.hist.length > 0 && <RecordsTable recs={ev.hist} file={`evidencia_${row.id}.csv`} />}
      {ev.refs && ev.refs.length > 0 && (
        <DataTable
          rows={ev.refs}
          rowKey={(r, i) => `${r.id}-${i}`}
          file={`evidencia_${row.id}_adjuntos.csv`}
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
