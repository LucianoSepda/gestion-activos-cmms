import { useMemo } from 'react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Estimate, Note } from '../ui';
import { Chart } from '../Chart';
import { CohortKpis } from '../Kpi';
import { trendFigure } from '../figures';
import { CLOSE_RULE, COHORT_RULE, TYPE_RULE, scopeLabel } from '../../core/cohort';
import { fmtInt, fmtMonthKey, fmtNum, fmtPct } from '../../core/format';
import { PILOT } from '../../core/caseDecisions';

export function Indicadores({ ctx }: { ctx: Ctx }) {
  const { view, engine } = ctx;
  const scope = scopeLabel(ctx.project.filters);
  const trend = useMemo(() => (view ? trendFigure(view.trend) : null), [view]);
  return (
    <div className="stack">
      {view ? (
        <Card title="Cohorte correctiva cerrada 2025" scope={`${scope} · ${engine.loteApplied ? 'Base + lote 07' : 'Base'}`}>
          <Note tone="ctx">
            <strong>Filtro exacto.</strong> {COHORT_RULE}. Cierre: {CLOSE_RULE}. Pendientes = candidatos que no cumplen el cierre. N cuenta avisos distintos; horas y costos se suman una vez por fila elegible.
          </Note>
          <div style={{ margin: 'var(--space-3) 0' }}>
            <CohortKpis ctx={ctx} ids={['avisos', 'detencion', 'dn', 'costoAviso']} />
          </div>
          <DataTable
            rows={[view.cohort]}
            rowKey={() => 'c'}
            file="cohorte_resumen.csv"
            caption="Resumen de la cohorte"
            cols={[
              { key: 'n', label: 'Avisos N', num: true, render: (c) => fmtInt(c.avisos), csv: (c) => c.avisos },
              { key: 'f', label: 'Filas', num: true, render: (c) => fmtInt(c.closed.length), csv: (c) => c.closed.length },
              { key: 'd', label: 'Detención D (h)', num: true, render: (c) => fmtNum(c.downtime.total, 1), csv: (c) => c.downtime.total },
              { key: 'dn', label: 'D/N (h/aviso)', num: true, render: (c) => (c.avisos ? fmtNum(c.downtime.total / c.avisos, 4) : 'No estimable'), csv: (c) => (c.avisos ? c.downtime.total / c.avisos : null) },
              { key: 'c', label: 'Costo directo (CLP)', num: true, render: (c) => fmtInt(c.cost.total), csv: (c) => c.cost.total },
              { key: 'cn', label: 'Costo por aviso (CLP)', num: true, render: (c) => (c.avisos ? fmtInt(c.cost.total / c.avisos) : 'No estimable'), csv: (c) => (c.avisos ? c.cost.total / c.avisos : null) },
              { key: 'q', label: 'Modos Q', num: true, render: (c) => fmtInt(c.modes), csv: (c) => c.modes },
              { key: 'p', label: 'Pendientes', num: true, render: (c) => fmtInt(c.pendingAvisos), csv: (c) => c.pendingAvisos },
            ]}
          />
          {view.cohort.conflicts.length > 0 ? (
            <Note tone="crit">
              {view.cohort.conflicts.length} aviso(s) con modos incompatibles: {view.cohort.conflicts.map((c) => `${c.aviso} (${c.modes.join(' / ')})`).join('; ')}. Se informan en lugar de asignarse dos veces.
            </Note>
          ) : (
            <p className="muted small" style={{ marginTop: 8 }}>
              <Badge tone="ok">Sin conflictos</Badge> Ningún aviso de este alcance presenta modos incompatibles.
            </p>
          )}
        </Card>
      ) : (
        <Note tone="pend">Falta el historial (CSV 00): la cohorte no es estimable.</Note>
      )}

      {view && (
        <div className="grid two">
          <Card title="Tendencia por mes de creación" scope={`Cohorte correctiva cerrada 2025 · ${scope}`}>
            <Chart fig={trend!} label="Tendencia mensual" height={300} />
            <DataTable
              rows={view.trend}
              rowKey={(t) => t.month}
              file="tendencia_mensual.csv"
              caption="Tendencia mensual"
              cols={[
                { key: 'm', label: 'Mes', nowrap: true, render: (t) => fmtMonthKey(t.month), csv: (t) => t.month },
                { key: 'a', label: 'Avisos', num: true, render: (t) => fmtInt(t.avisos), csv: (t) => t.avisos },
                { key: 'h', label: 'Detención h', num: true, render: (t) => fmtNum(t.downtime, 1), csv: (t) => t.downtime },
                { key: 'c', label: 'Costo CLP', num: true, render: (t) => fmtInt(t.cost), csv: (t) => t.cost },
              ]}
            />
          </Card>
          <Card title="Resumen por tipo de mantenimiento" scope={`${TYPE_RULE} · planta, sin filtros`}>
            <p className="muted small">Vista general distinta de la cohorte correctiva: aquí aparece la preventiva del lote 07, que no entra a la cohorte.</p>
            <DataTable
              rows={engine.types}
              rowKey={(t) => t.tipo}
              file="resumen_por_tipo.csv"
              caption="Resumen por tipo"
              cols={[
                { key: 't', label: 'Tipo', nowrap: true, render: (t) => t.tipo },
                { key: 'o', label: 'OT', num: true, render: (t) => fmtInt(t.ot), csv: (t) => t.ot },
                { key: 'h', label: 'Detención h', num: true, render: (t) => fmtNum(t.downtime, 1), csv: (t) => t.downtime },
                { key: 'hh', label: 'HH', num: true, render: (t) => fmtNum(t.hh, 1), csv: (t) => t.hh },
                { key: 'c', label: 'Costo CLP', num: true, render: (t) => fmtInt(t.cost), csv: (t) => t.cost },
                { key: 's', label: 'Proporción costo', num: true, render: (t) => fmtPct(t.share), csv: (t) => t.share },
              ]}
            />
          </Card>
        </div>
      )}

      <Card title="Indicadores de los seis pilotos" scope="Ocurrencias 2025 del CSV 03 y exposición 2025 del CSV 02 · no dependen de los filtros ni del lote">
        <Note tone="ctx">
          Otra población: la cohorte cuenta avisos cerrados del historial; aquí se cuentan <strong>eventos confirmados por ocurrencia</strong>, incluidos los abiertos al corte, y se dividen por horas de marcha del mismo equipo y
          período. Una OT cerrada no sustituye un evento confirmado.
        </Note>
        {engine.pilots.length === 0 ? (
          <div className="empty">Falta el maestro de activos (CSV 01).</div>
        ) : (
          <DataTable
            rows={engine.pilots}
            rowKey={(p) => p.equipo}
            selected={(p) => p.equipo === PILOT.equipo}
            file="indicadores_pilotos.csv"
            caption="Indicadores de pilotos"
            cols={[
              { key: 'e', label: 'Equipo', nowrap: true, render: (p) => p.equipo },
              { key: 'r', label: 'H requeridas', num: true, render: (p) => (p.req === null ? 'Sin dato' : fmtNum(p.req, 1)), csv: (p) => p.req },
              { key: 'm', label: 'H marcha', num: true, render: (p) => (p.marcha === null ? 'Sin dato' : fmtNum(p.marcha, 1)), csv: (p) => p.marcha },
              { key: 'i', label: 'H indisp.', num: true, render: (p) => (p.indisp === null ? 'Sin dato' : fmtNum(p.indisp, 1)), csv: (p) => p.indisp },
              { key: 'ev', label: 'Eventos (abiertos)', num: true, render: (p) => (p.events === null ? 'Sin dato' : `${p.events} (${p.openEvents})`), csv: (p) => p.events },
              { key: 't', label: 'Fallas/1.000 h', num: true, render: (p) => <Estimate e={p.rate} fmt={(n) => fmtNum(n, 4)} />, csv: (p) => p.rate.value },
              { key: 'mt', label: 'MTBF h', num: true, render: (p) => <Estimate e={p.mtbf} fmt={(n) => fmtNum(n, 1)} />, csv: (p) => p.mtbf.value },
              { key: 'd', label: 'Disponibilidad', num: true, render: (p) => <Estimate e={p.availability} fmt={(n) => fmtPct(n, 2)} />, csv: (p) => p.availability.value },
              { key: 'n', label: 'Notas', minWidth: 220, render: (p) => p.notes.join(' ') || `${p.months} meses` },
            ]}
          />
        )}
        <p className="muted small" style={{ marginTop: 8 }}>
          <Badge variant="calculo" /> Tasa = 1.000 × eventos / horas de marcha · MTBF = horas de marcha / eventos · Disponibilidad = 1 − horas indisponibles en ventana / horas requeridas. Denominador ausente o cero → «No estimable»; cero
          eventos con marcha positiva → tasa 0 y MTBF sin estimación finita.
        </p>
      </Card>
    </div>
  );
}

