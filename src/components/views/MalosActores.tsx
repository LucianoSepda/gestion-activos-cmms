import { useCallback, useMemo, useState } from 'react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, Seg, Tabs } from '../ui';
import { Chart } from '../Chart';
import { jackKnifeFigure, paretoFigure } from '../figures';
import { CRITERIA, EQUALITY_RULE, paretoTop, type Criterion, type Quadrant } from '../../core/badActors';
import { scopeLabel } from '../../core/cohort';
import { fmtInt, fmtNum } from '../../core/format';
import { PILOT } from '../../core/caseDecisions';
import { openMode } from './Resumen';
import type { View } from '../../core/engine';

type JkScope = 'actual' | 'planta' | 'bombas';

const QTONE: Record<Quadrant, 'crit' | 'pend' | 'ctx' | 'neutral'> = { 'Agudo y crónico': 'crit', Crónico: 'pend', Agudo: 'ctx', 'Bajo ambos cortes': 'neutral' };

export function MalosActores({ ctx }: { ctx: Ctx }) {
  const { view, plant, pumps } = ctx;
  const [crit, setCrit] = useState<Criterion>('frecuencia');
  const [jks, setJks] = useState<JkScope>('actual');
  const scopeTxt = scopeLabel(ctx.project.filters);
  const jkView: View | null = jks === 'actual' ? view : jks === 'planta' ? plant : pumps;
  const jkScope = jks === 'actual' ? scopeTxt : jks === 'planta' ? 'Planta (todas las familias)' : 'Familia Bomba centrífuga';
  const pFig = useMemo(() => (view ? paretoFigure(paretoTop(view.paretos[crit].rows, 10), crit) : null), [view, crit]);
  const jFig = useMemo(() => (jkView && jkView.jk.cutN !== null ? jackKnifeFigure(jkView.jk, PILOT.modo) : null), [jkView]);
  const onPareto = useCallback((m: unknown) => view && typeof m === 'string' && openMode(ctx, view.stats, m, scopeTxt), [ctx, view, scopeTxt]);
  const onJk = useCallback((m: unknown) => jkView && typeof m === 'string' && openMode(ctx, jkView.stats, m, jkScope), [ctx, jkView, jkScope]);

  if (!view) return <Note tone="pend">Falta el historial (CSV 00).</Note>;
  const P = view.paretos[crit];
  const cl = CRITERIA.find((c) => c.id === crit)!;
  const dec = crit === 'detencion' ? 1 : 0;

  return (
    <div className="stack">
      <Card
        title={`Pareto por ${cl.label.toLowerCase()}`}
        scope={`Cohorte correctiva cerrada 2025 · ${scopeTxt} · ${P.rows.length} modos · total ${fmtNum(P.total, dec)} ${cl.unit}`}
        actions={<Tabs label="Criterio del Pareto" value={crit} onChange={setCrit} options={CRITERIA.map((c) => ({ id: c.id, label: c.label }))} />}
      >
        {P.rows.length === 0 ? (
          <div className="empty">Sin resultados para este filtro.</div>
        ) : (
          <>
            <Chart fig={pFig!} label={`Pareto por ${cl.label}`} height={380} onPointClick={onPareto} />
            <p className="muted small">
              Orden descendente; los empates se resuelven por nombre del modo (orden de código, igual al libro). El acumulado (eje derecho, 0–100 %) usa el total de la población completa; «Otros» agrupa la cola al final y la tabla
              conserva el detalle.
            </p>
          </>
        )}
        <DataTable
          tall
          rows={P.rows}
          rowKey={(r) => r.modo}
          file={`pareto_${crit}.csv`}
          caption={`Pareto por ${cl.label}`}
          cols={[
            { key: 'k', label: '#', num: true, render: (r) => r.rank },
            { key: 'm', label: 'Modo', minWidth: 180, render: (r) => r.modo },
            { key: 'v', label: `${cl.label} (${cl.unit})`, num: true, render: (r) => fmtNum(r.value, dec), csv: (r) => r.value },
            { key: 's', label: 'Proporción', num: true, render: (r) => `${fmtNum(r.share * 100, 2)} %`, csv: (r) => r.share },
            { key: 'c', label: 'Acumulado', num: true, render: (r) => `${fmtNum(r.cumulative * 100, 2)} %`, csv: (r) => r.cumulative },
            { key: 'o', label: 'Registros', nowrap: true, render: (r) => <button className="btn link" type="button" onClick={() => openMode(ctx, view.stats, r.modo, scopeTxt)}>OT y avisos</button>, csv: () => '' },
          ]}
        />
      </Card>

      <Card
        title="Jack Knife"
        scope={`Cohorte correctiva cerrada 2025 · ${jkScope} · ejes logarítmicos base 10`}
        actions={<Seg label="Alcance del Jack Knife" value={jks} onChange={setJks} options={[{ id: 'actual', label: 'Filtros actuales' }, { id: 'planta', label: 'Planta' }, { id: 'bombas', label: 'Bomba centrífuga' }]} />}
      >
        <DataTable
          rows={[
            { k: 'Filtros actuales', v: view },
            { k: 'Planta', v: plant },
            { k: 'Bomba centrífuga', v: pumps },
          ].filter((x) => x.v)}
          rowKey={(x) => x.k}
          file="cortes_jack_knife.csv"
          caption="Cortes por alcance"
          selected={(x) => x.v === jkView}
          cols={[
            { key: 'a', label: 'Alcance', nowrap: true, render: (x) => x.k },
            { key: 'n', label: 'N avisos', num: true, render: (x) => fmtInt(x.v!.jk.N), csv: (x) => x.v!.jk.N },
            { key: 'q', label: 'Q modos', num: true, render: (x) => fmtInt(x.v!.jk.Q), csv: (x) => x.v!.jk.Q },
            { key: 'd', label: 'D horas', num: true, render: (x) => fmtNum(x.v!.jk.D, 1), csv: (x) => x.v!.jk.D },
            { key: 'cn', label: 'Corte N/Q', num: true, render: (x) => (x.v!.jk.cutN === null ? 'No estimable' : fmtNum(x.v!.jk.cutN, 6)), csv: (x) => x.v!.jk.cutN },
            { key: 'cd', label: 'Corte D/N (h/aviso)', num: true, render: (x) => (x.v!.jk.cutD === null ? 'No estimable' : fmtNum(x.v!.jk.cutD, 6)), csv: (x) => x.v!.jk.cutD },
          ]}
        />
        {jFig ? (
          <Chart fig={jFig} label={`Jack Knife ${jkScope}`} height={440} onPointClick={onJk} />
        ) : (
          <div className="empty">Sin modos para dibujar en este alcance.</div>
        )}
        <Note>
          X = avisos distintos por modo; Y = detención media (h/aviso). Cortes N/Q y D/N calculados en el mismo alcance. Crónico: frecuencia ≥ N/Q. Agudo: detención media ≥ D/N. {EQUALITY_RULE} El punto destacado es{' '}
          {PILOT.modo}.
        </Note>
        {jkView && jkView.jk.notRepresentable.length > 0 && (
          <Note tone="pend">
            <strong>Puntos no representables en escala logarítmica:</strong> {jkView.jk.notRepresentable.map((p) => `${p.modo} (${p.reason})`).join('; ')}. Se conservan en la tabla.
          </Note>
        )}
        {jkView && (
          <DataTable
            tall
            rows={[...jkView.jk.points].sort((a, b) => b.avisos - a.avisos || (b.meanDowntime ?? 0) - (a.meanDowntime ?? 0))}
            rowKey={(p) => p.modo}
            selected={(p) => p.modo === PILOT.modo}
            file={`jack_knife_${jks}.csv`}
            caption="Puntos del Jack Knife"
            cols={[
              { key: 'm', label: 'Modo', minWidth: 180, render: (p) => p.modo },
              { key: 'n', label: 'Avisos', num: true, render: (p) => fmtInt(p.avisos), csv: (p) => p.avisos },
              { key: 'd', label: 'Detención h', num: true, render: (p) => fmtNum(p.downtime, 1), csv: (p) => p.downtime },
              { key: 'y', label: 'Detención media h/aviso', num: true, render: (p) => fmtNum(p.meanDowntime, 3), csv: (p) => p.meanDowntime },
              { key: 'q', label: 'Cuadrante', nowrap: true, render: (p) => (p.quadrant ? <Badge tone={QTONE[p.quadrant]}>{p.quadrant}</Badge> : '—'), csv: (p) => p.quadrant },
              { key: 'r', label: 'En gráfico', nowrap: true, render: (p) => (p.representable ? 'Sí' : `No: ${p.reason}`) },
              { key: 'o', label: 'Registros', nowrap: true, render: (p) => <button className="btn link" type="button" onClick={() => openMode(ctx, jkView.stats, p.modo, jkScope)}>OT y avisos</button>, csv: () => '' },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
