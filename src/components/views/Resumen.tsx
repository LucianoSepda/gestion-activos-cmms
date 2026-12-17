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
import { Fundamento } from './Fundamento';

export function Resumen({ ctx }: { ctx: Ctx }) {
  const { view, engine } = ctx;
  const [crit, setCrit] = useState<Criterion>('frecuencia');
  const [fund, setFund] = useState(false);
  const scope = scopeLabel(ctx.project.filters);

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

