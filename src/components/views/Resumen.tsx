import { useMemo, useState } from 'react';
import type { Ctx } from '../context';
import { Card, DataTable, Modal, Note, Tabs } from '../ui';
import { CohortKpis } from '../Kpi';
import { Intervencion } from './Intervencion';
import { Chart } from '../Chart';
import { paretoFigure, trendFigure } from '../figures';
import { CRITERIA, paretoTop, type Criterion, type ModeStat } from '../../core/badActors';
import { scopeLabel } from '../../core/cohort';
import { fmtInt, fmtNum } from '../../core/format';
import { Fundamento, FUNDAMENTO_PREGUNTA } from './Fundamento';
import { ArrowRight, CalendarCheck, Database, ListChecks, type LucideIcon } from 'lucide-react';
import { checkSchedule } from '../../core/planning';
import { computeConcordance } from '../concordance';
import type { Route } from '../context';

export function Resumen({ ctx }: { ctx: Ctx }) {
  const { view, engine } = ctx;
  const [crit, setCrit] = useState<Criterion>('frecuencia');
  const [fund, setFund] = useState(false);
  const scope = scopeLabel(ctx.project.filters);

  const fig = useMemo(() => (view ? paretoFigure(paretoTop(view.paretos[crit].rows, 10), crit) : null), [view, crit]);
  const trend = useMemo(() => (view ? trendFigure(view.trend) : null), [view]);
  const plan = useMemo(() => (engine.orders && engine.capacity ? checkSchedule(engine.orders, engine.capacity, ctx.project.schedule) : null), [engine.orders, engine.capacity, ctx.project.schedule]);
  const conc = useMemo(() => computeConcordance(ctx.project).rows, [ctx.project.sources, ctx.project.schedule]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!view || !engine.cohort) {
    return <Note tone="pend">Falta el historial (CSV 00). Los indicadores de planta, Pareto y tendencia requieren esa fuente. Use «Cargar datos».</Note>;
  }
  const c = view.cohort;
  const critLabel = CRITERIA.find((x) => x.id === crit)!;
  const empty = c.avisos === 0;

  return (
    <div className="stack">
      <CohortKpis ctx={ctx} ids={['avisos', 'detencion', 'costo', 'pendientes']} />

      <div className="grid split">
        <Card
          title={`Pareto de modos por ${critLabel.label.toLowerCase()}`}
          scope={`Cohorte correctiva cerrada 2025 · ${scope} · ${fmtInt(view.stats.length)} modos · barras en ${critLabel.unit}, línea acumulada en %`}
          actions={<Tabs label="Criterio del Pareto" value={crit} onChange={setCrit} options={CRITERIA.map((x) => ({ id: x.id, label: x.label }))} />}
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

        <Intervencion ctx={ctx} onFundamento={() => setFund(true)} />
      </div>

      <div className="grid three cierre-cards">
        <CierreCard
          icon={Database}
          titulo="La fuente, a la vista"
          texto={engine.quality ? `${fmtInt(engine.quality.received)} filas recibidas · ${fmtInt(engine.quality.treated.length)} tratadas · ${fmtInt(engine.quality.inverted)} con cronología invertida · ${fmtInt(engine.quality.duplicates)} duplicados exactos` : 'Falta el historial (CSV 00).'}
          nota={engine.loteApplied ? 'Historial Base + lote 07' : 'Historial Base (CSV 00)'}
          enlace="Ver calidad de datos"
          ruta="datos"
          ctx={ctx}
        />
        <CierreCard
          icon={CalendarCheck}
          titulo="Un plan que cabe en la semana"
          texto={plan ? `${fmtInt(plan.programmed)} OT programadas · ${fmtNum(plan.hhTotal, 1)} HH comprometidas del 05 al 09/01/2026 · ${plan.feasible ? 'programa factible' : 'programa con conflictos'}` : 'Faltan la cartera (CSV 04) o la capacidad (CSV 05).'}
          nota={plan ? `${fmtInt(plan.deferred)} diferidas y ${fmtInt(plan.retained)} retenidas, con su motivo` : ''}
          enlace="Ver programa"
          ruta="planificacion"
          ctx={ctx}
        />
        <CierreCard
          icon={ListChecks}
          titulo="Comprobar antes de concluir"
          texto={`${fmtInt(conc.filter((r) => r.estado === 'Coincide').length)} de ${fmtInt(conc.length)} controles coinciden con los libros Excel del grupo`}
          nota={((n) => `Base y Base + lote 07 · ${n === 0 ? 'sin diferencias' : n === 1 ? '1 diferencia, documentada en Validación' : `${fmtInt(n)} diferencias, documentadas en Validación`}`)(conc.filter((r) => r.estado !== 'Coincide').length)}
          enlace="Ver validación"
          ruta="validacion"
          ctx={ctx}
        />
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
            caption="Tabla de modos de falla"
            cols={[
              { key: 'rank', label: '#', num: true, render: (r) => r.rank },
              { key: 'modo', label: 'Modo', minWidth: 180, render: (r) => r.modo },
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

      <Modal open={fund} onClose={() => setFund(false)} title="Fundamento de la intervención" subtitle={FUNDAMENTO_PREGUNTA}>
        {fund && <Fundamento ctx={ctx} onGo={(r) => { setFund(false); ctx.go(r); }} />}
      </Modal>
    </div>
  );
}

export function openMode(ctx: Ctx, stats: ModeStat[], modo: string, scope: string) {
  const s = stats.find((x) => x.modo === modo);
  if (s) ctx.showRecords(`OT y avisos · ${modo}`, `Cohorte correctiva cerrada 2025 · ${scope}`, s.records);
}

/** Tarjeta de cierre del Resumen: una cifra del motor y el enlace a su vista. */
function CierreCard({ icon: Icon, titulo, texto, nota, enlace, ruta, ctx }: { icon: LucideIcon; titulo: string; texto: string; nota: string; enlace: string; ruta: Route; ctx: Ctx }) {
  return (
    <section className="card cierre" aria-label={titulo}>
      <div className="cierre-t">
        <Icon size={18} aria-hidden="true" />
        <h3>{titulo}</h3>
      </div>
      <p>{texto}</p>
      {nota && <p className="muted small">{nota}</p>}
      <button className="btn link" type="button" onClick={() => ctx.go(ruta)}>
        {enlace} <ArrowRight size={14} aria-hidden="true" />
      </button>
    </section>
  );
}
