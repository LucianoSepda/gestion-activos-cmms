import { useState, type ReactNode } from 'react';
import { Banknote, Bell, Calculator, Hourglass, Timer, type LucideIcon } from 'lucide-react';
import type { Ctx } from './context';
import { Badge, Modal, Note } from './ui';
import { CLOSE_RULE, COHORT_RULE, scopeLabel } from '../core/cohort';
import { fmtClp, fmtH, fmtInt, fmtNum } from '../core/format';
import type { HistRecord } from '../core/history';
import { RecordsTable } from './RecordsTable';

export type CohortKpiId = 'avisos' | 'detencion' | 'costo' | 'pendientes' | 'dn' | 'costoAviso';

export interface KpiSpec {
  id: CohortKpiId;
  icon: LucideIcon;
  label: string;
  /** null = No estimable (nunca se muestra como 0). */
  value: string | null;
  unit: string;
  support: string;
  reason?: string;
  formula: string;
  unidad: string;
  numerador: ReactNode;
  denominador: ReactNode;
  records: HistRecord[];
  recordsLabel: string;
}

/** Especificación de cada indicador de la cohorte, calculada desde la vista filtrada. */
export function cohortKpi(ctx: Ctx, id: CohortKpiId): KpiSpec {
  const c = ctx.view!.cohort;
  const N = c.avisos;
  const noN = 'Sin avisos cerrados en este alcance: el denominador N es cero.';
  switch (id) {
    case 'avisos':
      return { id, icon: Bell, label: 'Avisos cerrados', value: fmtInt(N), unit: 'avisos', support: 'Cohorte correctiva 2025', formula: 'N = avisos distintos con al menos una fila elegible y cerrada', unidad: 'avisos', numerador: `${fmtInt(N)} avisos distintos (${fmtInt(c.closed.length)} filas)`, denominador: 'No aplica (conteo)', records: c.closed, recordsLabel: 'filas de la cohorte' };
    case 'detencion':
      return {
        id,
        icon: Timer,
        label: 'Horas de detención',
        value: fmtNum(c.downtime.total, 1),
        unit: 'h',
        support: N ? `D/N = ${fmtNum(c.downtime.total / N, 2)} h/aviso` : 'D/N no estimable',
        formula: 'D = Σ Downtime_h, una vez por fila elegible (horas registradas)',
        unidad: 'h',
        numerador: `${fmtH(c.downtime.total, 1)} en ${fmtInt(c.downtime.rows)} filas${c.downtime.missing ? ` · ${c.downtime.missing} sin dato (no se suman como cero)` : ''}`,
        denominador: 'No aplica (suma)',
        records: c.closed,
        recordsLabel: 'filas de la cohorte',
      };
    case 'costo':
      return {
        id,
        icon: Banknote,
        label: 'Costo directo',
        value: fmtNum(c.cost.total / 1e6, 1),
        unit: 'M CLP',
        support: fmtClp(c.cost.total),
        formula: 'C = Σ Costo_total_CLP, una vez por fila elegible (costo directo)',
        unidad: 'CLP',
        numerador: `${fmtClp(c.cost.total)} en ${fmtInt(c.cost.rows)} filas${c.cost.missing ? ` · ${c.cost.missing} sin dato` : ''}`,
        denominador: 'No aplica (suma)',
        records: c.closed,
        recordsLabel: 'filas de la cohorte',
      };
    case 'pendientes':
      return { id, icon: Hourglass, label: 'Avisos pendientes', value: fmtInt(c.pendingAvisos), unit: 'avisos', support: 'Candidatos sin cierre al corte', formula: 'Avisos distintos de candidatos que no cumplen el cierre al corte', unidad: 'avisos', numerador: `${fmtInt(c.pendingAvisos)} avisos (${fmtInt(c.pending.length)} filas)`, denominador: 'No aplica. No se obtiene contando celdas vacías del historial.', records: c.pending, recordsLabel: 'filas pendientes' };
    case 'dn':
      return {
        id,
        icon: Calculator,
        label: 'Detención media D/N',
        value: N ? fmtNum(c.downtime.total / N, 2) : null,
        unit: 'h/aviso',
        support: 'Corte de agudeza del Jack Knife',
        reason: N ? undefined : noN,
        formula: 'D/N = Σ Downtime_h / avisos distintos',
        unidad: 'h/aviso',
        numerador: `D = ${fmtH(c.downtime.total, 1)}`,
        denominador: `N = ${fmtInt(N)} avisos`,
        records: c.closed,
        recordsLabel: 'filas de la cohorte',
      };
    case 'costoAviso':
      return {
        id,
        icon: Banknote,
        label: 'Costo por aviso',
        value: N ? fmtNum(c.cost.total / N / 1e6, 2) : null,
        unit: 'M CLP/aviso',
        support: N ? fmtClp(c.cost.total / N) : 'Sin avisos en el alcance',
        reason: N ? undefined : noN,
        formula: 'C/N = Σ Costo_total_CLP / avisos distintos',
        unidad: 'CLP/aviso',
        numerador: `C = ${fmtClp(c.cost.total)}`,
        denominador: `N = ${fmtInt(N)} avisos`,
        records: c.closed,
        recordsLabel: 'filas de la cohorte',
      };
  }
}

export function KpiCard({ spec, onOpen }: { spec: KpiSpec; onOpen: () => void }) {
  const Icon = spec.icon;
  const na = spec.value === null;
  return (
    <div className={`kpi ${na ? 'kpi-na' : ''}`} role="listitem">
      <span className="kpi-head">
        <span className="kpi-icon" aria-hidden="true">
          <Icon size={18} />
        </span>
        <span className="label">{spec.label}</span>
      </span>
      {na ? (
        <span className="value value-na">
          <Badge variant="no-estimable" />
        </span>
      ) : (
        <span className="value">
          {spec.value}
          <span className="unit">{spec.unit}</span>
        </span>
      )}
      <span className="hint">
        {na ? spec.reason : spec.support}
        <span className="no-print">
          {' · '}
          <button className="btn link" type="button" onClick={onOpen} aria-label={`Ver fórmula de ${spec.label}`}>
            ver fórmula
          </button>
        </span>
      </span>
    </div>
  );
}

/** Fila de tarjetas con su panel lateral de fórmula. */
export function CohortKpis({ ctx, ids }: { ctx: Ctx; ids: CohortKpiId[] }) {
  const [open, setOpen] = useState<CohortKpiId | null>(null);
  const specs = ids.map((id) => cohortKpi(ctx, id));
  const sel = specs.find((s) => s.id === open) ?? null;
  return (
    <>
      <div className="grid kpis" role="list" aria-label="Indicadores de la cohorte">
        {specs.map((s) => (
          <KpiCard key={s.id} spec={s} onOpen={() => setOpen(s.id)} />
        ))}
      </div>
      <Modal drawer open={!!sel} onClose={() => setOpen(null)} title={sel?.label ?? ''} subtitle={`Alcance: ${scopeLabel(ctx.project.filters)}`}>
        {sel && <FormulaPanel ctx={ctx} spec={sel} />}
      </Modal>
    </>
  );
}

function FormulaPanel({ ctx, spec }: { ctx: Ctx; spec: KpiSpec }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <div className="formula-box">
        <div className="muted small">Fórmula</div>
        <div className="formula">{spec.formula}</div>
        <div className="formula-value">
          {spec.value === null ? <Badge variant="no-estimable" /> : `${spec.value} ${spec.unit}`}
        </div>
        {spec.reason && <div className="small">{spec.reason}</div>}
      </div>
      <dl className="fact">
        <dt>Numerador</dt>
        <dd>{spec.numerador}</dd>
        <dt>Denominador</dt>
        <dd>{spec.denominador}</dd>
        <dt>Unidad</dt>
        <dd>{spec.unidad}</dd>
        <dt>Período</dt>
        <dd>Creación 01/01/2025 – 31/12/2025 (hasta 01/01/2026 exclusivo); corte 31/12/2025</dd>
        <dt>Población</dt>
        <dd className="small">
          {COHORT_RULE}
          <br />
          {spec.id === 'pendientes' ? `No cumple: ${CLOSE_RULE}` : `Cierre: ${CLOSE_RULE}`}
          <br />
          Alcance: {scopeLabel(ctx.project.filters)}
        </dd>
        <dt>Origen</dt>
        <dd>
          {ctx.engine.loteApplied ? '00_Descarga_CMMS.csv + 07_Lote_prueba.csv' : '00_Descarga_CMMS.csv'} · {ctx.dataLabel} <Badge variant="fuente" /> <Badge variant="calculo" />
        </dd>
      </dl>
      {ctx.view!.cohort.conflicts.length > 0 && <Note tone="crit">{ctx.view!.cohort.conflicts.length} aviso(s) con modos incompatibles; se informan en Indicadores.</Note>}
      <button className="btn" type="button" aria-expanded={show} onClick={() => setShow(!show)}>
        {show ? 'Ocultar registros' : `Ver ${fmtInt(spec.records.length)} ${spec.recordsLabel}`}
      </button>
      {show && <RecordsTable recs={spec.records} file={`registros_${spec.id}.csv`} />}
    </>
  );
}
