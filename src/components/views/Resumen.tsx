import { useMemo, useState } from 'react';
import type { Ctx } from '../context';
import { Card, Chip, DataTable, Kind, Modal, Note, Seg } from '../ui';
import { Chart } from '../Chart';
import { paretoFigure, trendFigure } from '../figures';
import { CRITERIA, paretoTop, type Criterion, type ModeStat } from '../../core/badActors';
import { CLOSE_RULE, COHORT_RULE, scopeLabel } from '../../core/cohort';
import { fmtClp, fmtH, fmtInt, fmtNum } from '../../core/format';
import { PILOT, EXECUTION_STATUS } from '../../core/caseDecisions';
import { checkSchedule } from '../../core/planning';
import { Fundamento } from './Fundamento';
import type { HistRecord } from '../../core/history';

type KpiId = 'avisos' | 'detencion' | 'costo' | 'pendientes';

export function pilotSummary(ctx: Ctx) {
  const { engine, project } = ctx;
  const scen = engine.scenarios.find((s) => s.equipo === PILOT.equipo && s.modo === PILOT.modo) ?? null;
  const econ = engine.economics.find((e) => e.treatment.equipo === PILOT.equipo && e.treatment.modo === PILOT.modo) ?? null;
  const asset = engine.assets?.find((a) => a.equipo === PILOT.equipo) ?? null;
  const order = engine.orders?.find((o) => o.ot === PILOT.ot) ?? null;
  const sched = engine.orders && engine.capacity ? checkSchedule(engine.orders, engine.capacity, project.schedule) : null;
  const entry = sched?.entries.find((e) => e.ot === PILOT.ot) ?? null;
  const plan = project.schedule.find((e) => e.ot === PILOT.ot) ?? null;
  return { scen, econ, asset, order, sched, entry, plan };
}

export function Resumen({ ctx }: { ctx: Ctx }) {
  const { view, engine } = ctx;
  const [crit, setCrit] = useState<Criterion>('frecuencia');
  const [kpi, setKpi] = useState<KpiId | null>(null);
  const [fund, setFund] = useState(false);
  const scope = scopeLabel(ctx.project.filters);
  const ps = pilotSummary(ctx);

  const fig = useMemo(() => (view ? paretoFigure(paretoTop(view.paretos[crit].rows, 10), crit) : null), [view, crit]);
  const trend = useMemo(() => (view ? trendFigure(view.trend) : null), [view]);

  if (!view || !engine.cohort) {
    return <Note tone="pend">Falta el historial (CSV 00). Los indicadores de planta, Pareto y tendencia requieren esa fuente. Use «Cargar datos».</Note>;
  }
  const c = view.cohort;
  const critLabel = CRITERIA.find((x) => x.id === crit)!;
  const empty = c.avisos === 0;

  return (
    <div className="stack">
      <div className="grid kpis" role="list" aria-label="Indicadores principales">
        <Kpi label="Avisos cerrados" value={fmtInt(c.avisos)} unit="avisos" hint="Cohorte correctiva 2025" onOpen={() => setKpi('avisos')} />
        <Kpi label="Horas de detención" value={fmtNum(c.downtime.total, 1)} unit="h" hint={`D/N = ${c.avisos ? fmtNum(c.downtime.total / c.avisos, 2) : '—'} h/aviso`} onOpen={() => setKpi('detencion')} />
        <Kpi label="Costo directo" value={fmtNum(c.cost.total / 1e6, 1)} unit="M CLP" hint={fmtClp(c.cost.total)} onOpen={() => setKpi('costo')} />
        <Kpi label="Avisos pendientes" value={fmtInt(c.pendingAvisos)} unit="avisos" hint="Candidatos sin cierre al corte" onOpen={() => setKpi('pendientes')} />
      </div>

      <div className="grid split">
        <Card
          title={`Pareto de modos por ${critLabel.label.toLowerCase()}`}
          scope={`Cohorte correctiva cerrada 2025 · ${scope} · ${fmtInt(view.stats.length)} modos · barras en ${critLabel.unit}, línea acumulada en %`}
          actions={<Seg label="Criterio del Pareto" value={crit} onChange={setCrit} options={CRITERIA.map((x) => ({ id: x.id, label: x.label }))} />}
        >
          {empty ? (
            <div className="empty">Sin avisos cerrados para este filtro. Use «Limpiar filtros».</div>
          ) : (
            <>
              <Chart fig={fig!} label={`Pareto por ${critLabel.label}. Líder: ${view.paretos[crit].rows[0]?.modo}.`} height={340} onPointClick={(m) => typeof m === 'string' && openMode(ctx, view.stats, m, scope)} />
              <p className="muted small">
                Diez primeros modos; «Otros» agrupa {Math.max(0, view.paretos[crit].rows.length - 10)} modos al final. El acumulado usa el total de los {fmtInt(view.paretos[crit].rows.length)} modos. Líder:{' '}
                <strong>{view.paretos[crit].rows[0]?.modo}</strong>.
              </p>
            </>
          )}
        </Card>

        <section className="card" aria-labelledby="interv">
          <div className="card-head">
            <div>
              <h2 id="interv">Intervención propuesta</h2>
              <div className="scope">Piloto fijo del caso docente · no cambia con filtros</div>
            </div>
          </div>
          {!ctx.caseApplies ? (
            <Note tone="pend">Las fuentes cargadas no contienen el activo piloto {PILOT.equipo}. Las decisiones del caso docente no se aplican a otros activos.</Note>
          ) : (
            <div className="stack" style={{ gap: 12 }}>
              <div>
                <strong style={{ fontSize: 'var(--fs-lg)' }}>{PILOT.equipo}</strong> · {PILOT.modo} <span className="muted small">(ID {PILOT.fmecaId})</span>
                <div className="muted small">
                  {ps.asset?.familia} · {ps.asset?.area}
                </div>
              </div>
              <div className="decision">
                <div>
                  <div className="lbl">Riesgo del escenario</div>
                  {ps.scen?.risk !== null && ps.scen?.risk !== undefined ? (
                    <div className="row">
                      <span className="big">{ps.scen.risk}</span>
                      <Chip tone={ps.scen.clase === 'Crítico' ? 'crit' : ps.scen.clase === 'Alto' ? 'pend' : 'ok'}>{ps.scen.clase}</Chip>
                    </div>
                  ) : (
                    <Chip tone="pend">No estimable</Chip>
                  )}
                  <div className="muted small">
                    F{ps.scen?.freq ?? '—'} × S{ps.scen?.maxSev ?? '—'} · {ps.scen?.events ?? '—'} eventos 2025
                  </div>
                </div>
                <div>
                  <div className="lbl">Beneficio neto anual</div>
                  {ps.econ?.result.benefit !== null && ps.econ?.result.benefit !== undefined ? (
                    <>
                      <span className="big">{fmtNum(ps.econ.result.benefit / 1e6, 2)}</span> <span className="muted">M CLP/año</span>
                      <div className="muted small">Estimación, supuestos CSV 06</div>
                    </>
                  ) : (
                    <Chip tone="pend">No estimable</Chip>
                  )}
                </div>
              </div>
              <div className="row">
                <button className="btn primary" type="button" onClick={() => setFund(true)}>
                  Ver fundamento
                </button>
                <Chip tone="sim">{EXECUTION_STATUS}</Chip>
              </div>
              <dl className="fact" style={{ gridTemplateColumns: '96px minmax(0, 1fr)' }}>
                <dt>Acción</dt>
                <dd className="small">
                  {PILOT.ot}: inspección diagnóstica de succión · <span className="muted">decisión propuesta</span>
                </dd>
                <dt>Restricción</dt>
                <dd className="small">
                  {ps.plan?.status === 'Programada' ? `Única ventana ${ps.plan.fecha.split('-').reverse().join('/')} ${ps.plan.inicio}–${ps.plan.fin} (2 técnicos): difiere TF-02. ` : 'No programada. '}
                  Sin tarea proactiva acreditada; el cambio requiere ingeniería.
                </dd>
              </dl>
            </div>
          )}
        </section>
      </div>

      <div className="grid two">
        <Card title="Tendencia mensual" scope={`Mes de creación · cohorte correctiva cerrada 2025 · ${scope}`}>
          {empty ? <div className="empty">Sin datos para este filtro.</div> : <Chart fig={trend!} label="Tendencia mensual de avisos y detención" height={300} />}
        </Card>
        <Card title="Modos de falla" scope={`Cohorte correctiva cerrada 2025 · ${scope} · orden por ${critLabel.label.toLowerCase()}`}>
          <DataTable
            tall
            rows={view.paretos[crit].rows}
            rowKey={(r) => r.modo}
            file={`modos_${crit}.csv`}
            caption="Modos de falla"
            cols={[
              { key: 'rank', label: '#', num: true, render: (r) => r.rank },
              { key: 'modo', label: 'Modo', render: (r) => r.modo },
              { key: 'n', label: 'Avisos', num: true, render: (r) => fmtInt(view.stats.find((s) => s.modo === r.modo)!.avisos), csv: (r) => view.stats.find((s) => s.modo === r.modo)!.avisos },
              { key: 'h', label: 'Detención h', num: true, render: (r) => fmtNum(view.stats.find((s) => s.modo === r.modo)!.downtime, 1), csv: (r) => view.stats.find((s) => s.modo === r.modo)!.downtime },
              { key: 'acc', label: 'Acum.', num: true, render: (r) => `${fmtNum(r.cumulative * 100, 1)} %`, csv: (r) => r.cumulative },
              {
                key: 'ot',
                label: 'Registros',
                render: (r) => (
                  <button className="btn link" type="button" onClick={() => openMode(ctx, view.stats, r.modo, scope)}>
                    OT y avisos
                  </button>
                ),
                csv: () => '',
              },
            ]}
          />
        </Card>
      </div>

      <Modal open={kpi !== null} onClose={() => setKpi(null)} title={kpiTitle(kpi)} subtitle={`Alcance: ${scope}`}>
        {kpi && <KpiDetail ctx={ctx} kpi={kpi} />}
      </Modal>
      <Modal open={fund} onClose={() => setFund(false)} title="Fundamento de la intervención" subtitle="¿Por qué intervenir esta bomba si otro modo lidera el Pareto de planta?">
        {fund && <Fundamento ctx={ctx} onGo={(r) => { setFund(false); ctx.go(r); }} />}
      </Modal>
    </div>
  );
}

export function openMode(ctx: Ctx, stats: ModeStat[], modo: string, scope: string) {
  const s = stats.find((x) => x.modo === modo);
  if (s) ctx.showRecords(`OT y avisos · ${modo}`, `Cohorte correctiva cerrada 2025 · ${scope}`, s.records);
}

function Kpi({ label, value, unit, hint, onOpen }: { label: string; value: string; unit: string; hint: string; onOpen: () => void }) {
  return (
    <button className="kpi" type="button" onClick={onOpen} role="listitem" aria-label={`${label}: ${value} ${unit}. Abrir fórmula y registros`}>
      <span className="label">{label}</span>
      <span className="value">
        {value}
        <span className="unit">{unit}</span>
      </span>
      <span className="hint">{hint} · ver fórmula</span>
    </button>
  );
}

function kpiTitle(k: KpiId | null) {
  return k === 'avisos' ? 'Avisos cerrados' : k === 'detencion' ? 'Horas de detención' : k === 'costo' ? 'Costo directo' : 'Avisos pendientes';
}

function KpiDetail({ ctx, kpi }: { ctx: Ctx; kpi: KpiId }) {
  const c = ctx.view!.cohort;
  const recs: HistRecord[] = kpi === 'pendientes' ? c.pending : c.closed;
  const rows: [string, React.ReactNode][] =
    kpi === 'avisos'
      ? [
          ['Fórmula', 'N = número de avisos distintos con al menos una fila elegible y cerrada'],
          ['Unidad', 'avisos'],
          ['Numerador', `${fmtInt(c.avisos)} avisos distintos (${fmtInt(c.closed.length)} filas)`],
          ['Denominador', 'No aplica (conteo)'],
        ]
      : kpi === 'detencion'
        ? [
            ['Fórmula', 'D = Σ Downtime_h, una vez por fila elegible (horas registradas, sin corrección por duración)'],
            ['Unidad', 'h'],
            ['Numerador', `${fmtH(c.downtime.total, 1)} en ${fmtInt(c.downtime.rows)} filas${c.downtime.missing ? ` · ${c.downtime.missing} sin dato (no se suman como cero)` : ''}`],
            ['Denominador', `No aplica. Derivado D/N = ${c.avisos ? fmtNum(c.downtime.total / c.avisos, 6) : '—'} h/aviso`],
          ]
        : kpi === 'costo'
          ? [
              ['Fórmula', 'C = Σ Costo_total_CLP, una vez por fila elegible (costo directo)'],
              ['Unidad', 'CLP'],
              ['Numerador', `${fmtClp(c.cost.total)} en ${fmtInt(c.cost.rows)} filas${c.cost.missing ? ` · ${c.cost.missing} sin dato` : ''}`],
              ['Denominador', `No aplica. Derivado costo por aviso = ${c.avisos ? fmtClp(c.cost.total / c.avisos) : '—'}`],
            ]
          : [
              ['Fórmula', 'Avisos distintos de candidatos que no cumplen el cierre al corte'],
              ['Unidad', 'avisos'],
              ['Numerador', `${fmtInt(c.pendingAvisos)} avisos (${fmtInt(c.pending.length)} filas)`],
              ['Denominador', 'No aplica (conteo). No se obtiene contando celdas vacías del historial.'],
            ];
  return (
    <>
      <dl className="fact">
        <dt>Período</dt>
        <dd>Creación 01/01/2025 – 31/12/2025 (hasta 01/01/2026 exclusivo); corte 31/12/2025</dd>
        <dt>Población</dt>
        <dd className="small">
          {COHORT_RULE}
          <br />
          {kpi === 'pendientes' ? `No cumple: ${CLOSE_RULE}` : `Cierre: ${CLOSE_RULE}`}
          <br />
          Alcance: {scopeLabel(ctx.project.filters)}
        </dd>
        {rows.map(([k, v]) => (
          <FactRow key={k} k={k} v={v} />
        ))}
        <dt>Origen</dt>
        <dd>
          <Kind k="fuente" /> {ctx.engine.loteApplied ? '00_Descarga_CMMS.csv + 07_Lote_prueba.csv' : '00_Descarga_CMMS.csv'} · {ctx.dataLabel} <Kind k="calculo" />
        </dd>
      </dl>
      {c.conflicts.length > 0 && <Note tone="crit">{c.conflicts.length} aviso(s) con modos incompatibles; se informan en Indicadores.</Note>}
      <RecordsTable recs={recs} file={`registros_${kpi}.csv`} />
    </>
  );
}

function FactRow({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </>
  );
}

export function RecordsTable({ recs, file }: { recs: HistRecord[]; file: string }) {
  return (
    <DataTable
      tall
      limit={200}
      rows={recs}
      file={file}
      rowKey={(r) => r.id}
      caption="Registros de origen"
      cols={[
        { key: 'f', label: 'Archivo', render: (r) => r.file },
        { key: 'r', label: 'Fila', num: true, render: (r) => r.row },
        { key: 'ot', label: 'OT', render: (r) => r.ot },
        { key: 'av', label: 'Aviso', render: (r) => r.aviso || '—' },
        { key: 'eq', label: 'Equipo', nowrap: true, render: (r) => r.equipo },
        { key: 'cr', label: 'Creación', render: (r) => r.t['Fecha_creación'].replace(/-/g, '/') },
        { key: 'fi', label: 'Fin', render: (r) => (r.t['Fecha_fin'] ? r.t['Fecha_fin'].replace(/-/g, '/') : 'Sin fin') },
        { key: 'es', label: 'Estado', render: (r) => r.estado },
        { key: 'mo', label: 'Modo', render: (r) => r.modo || '—' },
        { key: 'dt', label: 'Detención h', num: true, render: (r) => (r.downtime.status === 'ok' ? fmtNum(r.downtime.value, 1) : 'Sin dato'), csv: (r) => r.t['Downtime_h'] },
        { key: 'co', label: 'Costo CLP', num: true, render: (r) => (r.costo.status === 'ok' ? fmtInt(r.costo.value) : 'Sin dato'), csv: (r) => r.t['Costo_total_CLP'] },
      ]}
    />
  );
}

