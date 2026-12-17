import { useMemo, useState } from 'react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note } from '../ui';
import { Chart } from '../Chart';
import { waterfallFigure } from '../figures';
import { ASSUMPTION_LABELS, evaluate, type Assumptions } from '../../core/economics';
import { ECONOMIA_NOTE, FOLLOW_UP, PILOT, origenTexto } from '../../core/caseDecisions';
import { fmtClp, fmtInt, fmtNum } from '../../core/format';

const KEYS = Object.keys(ASSUMPTION_LABELS) as (keyof Assumptions)[];

export function Economia({ ctx }: { ctx: Ctx }) {
  const { engine, project } = ctx;
  const [key, setKey] = useState(`${PILOT.equipo}|${PILOT.modo}`);
  const rows = engine.economics;
  const sel = rows.find((r) => `${r.treatment.equipo}|${r.treatment.modo}` === key) ?? rows[0];
  const override = sel ? project.econOverrides[`${sel.treatment.equipo}|${sel.treatment.modo}`] : undefined;
  const a: Assumptions | null = sel ? override ?? sel.assumptions : null;
  const res = useMemo(() => (sel && a ? evaluate(sel.base.H0, sel.base.C0, a) : null), [sel, a]);
  const fig = useMemo(() => (res && res.status === 'ok' && a?.ctrat !== null && a ? waterfallFigure(res.L0!, res.L1!, a.ctrat!) : null), [res, a]);

  if (!engine.present.has('06')) return <Note tone="pend">Falta el CSV 06 de tratamientos: la evaluación económica no es estimable.</Note>;
  if (!engine.cohort) return <Note tone="pend">Falta el historial (CSV 00): H0 y C0 no son estimables.</Note>;
  if (!sel || !a || !res) return null;
  const k = `${sel.treatment.equipo}|${sel.treatment.modo}`;
  const setA = (field: keyof Assumptions, raw: string) => {
    const n = raw.trim() === '' ? null : Number(raw.replace(',', '.'));
    ctx.update((p) => ({ ...p, econOverrides: { ...p.econOverrides, [k]: { ...(p.econOverrides[k] ?? sel.assumptions), [field]: n === null || Number.isNaN(n) ? null : n } } }));
  };
  const restore = () =>
    ctx.update((p) => {
      const o = { ...p.econOverrides };
      delete o[k];
      return { ...p, econOverrides: o };
    });
  const sc = engine.scenarios.find((s) => s.equipo === sel.treatment.equipo && s.modo === sel.treatment.modo);
    const pilotEcon = rows.find((r) => r.treatment.equipo === PILOT.equipo && r.treatment.modo === PILOT.modo);
  const pilotOv = project.econOverrides[`${PILOT.equipo}|${PILOT.modo}`];
  const pilotRes = pilotEcon ? (pilotOv ? evaluate(pilotEcon.base.H0, pilotEcon.base.C0, pilotOv) : pilotEcon.result) : null;

  return (
    <div className="stack">
      <Card title="Comparación de los seis tratamientos" scope="H0 y C0: cohorte correctiva cerrada 2025 del mismo equipo y modo, sin filtros · supuestos del CSV 06 · CLP/año estimados">
        <DataTable
          rows={rows.map((r) => {
            const kk = `${r.treatment.equipo}|${r.treatment.modo}`;
            const ov = project.econOverrides[kk];
            return { ...r, kk, ov, res: ov ? evaluate(r.base.H0, r.base.C0, ov) : r.result };
          })}
          rowKey={(r) => r.kk}
          selected={(r) => r.kk === k}
          file="economia_tratamientos.csv"
          caption="Tratamientos"
          cols={[
            { key: 'e', label: 'Equipo', nowrap: true, render: (r) => <button className="btn link" type="button" onClick={() => setKey(r.kk)}>{r.treatment.equipo}</button>, csv: (r) => r.treatment.equipo },
            { key: 'm', label: 'Modo', minWidth: 180, render: (r) => r.treatment.modo },
            { key: 'n', label: 'Avisos', num: true, render: (r) => fmtInt(r.base.avisos), csv: (r) => r.base.avisos },
            { key: 'h0', label: 'H0 h/año', num: true, render: (r) => fmtNum(r.base.H0, 1), csv: (r) => r.base.H0 },
            { key: 'c0', label: 'C0 CLP/año', num: true, render: (r) => fmtInt(r.base.C0), csv: (r) => r.base.C0 },
            { key: 'h1', label: 'H1 h/año', num: true, render: (r) => (r.res.H1 === null ? '—' : fmtNum(r.res.H1, 4)), csv: (r) => r.res.H1 },
            { key: 'l0', label: 'L0 CLP/año', num: true, render: (r) => (r.res.L0 === null ? '—' : fmtInt(r.res.L0)), csv: (r) => r.res.L0 },
            { key: 'l1', label: 'L1 CLP/año', num: true, render: (r) => (r.res.L1 === null ? '—' : fmtInt(r.res.L1)), csv: (r) => r.res.L1 },
            { key: 'ct', label: 'Ctrat CLP/año', num: true, render: (r) => fmtInt((r.ov ?? r.assumptions).ctrat), csv: (r) => (r.ov ?? r.assumptions).ctrat },
            { key: 'b', label: 'Beneficio neto CLP/año', num: true, render: (r) => (r.res.benefit === null ? <Badge variant="no-estimable" /> : fmtInt(r.res.benefit)), csv: (r) => r.res.benefit },
            { key: 'r', label: 'Riesgo', num: true, render: (r) => engine.scenarios.find((s) => s.equipo === r.treatment.equipo)?.risk ?? '—' },
            { key: 's', label: 'Supuestos', render: (r) => (r.ov ? <Badge tone="sim">Copia editada</Badge> : <Badge tone="neutral">CSV 06</Badge>), csv: (r) => (r.ov ? 'Copia editada' : 'CSV 06') },
          ]}
        />
        {engine.scenarios.filter((s) => s.escalate).map((s) => {
          const e = rows.find((r) => r.treatment.equipo === s.equipo);
          return (
            <Note key={s.equipo} tone="crit">
              {s.equipo} · {s.modo}: beneficio estimado {e?.result.benefit !== null && e ? fmtClp(e.result.benefit) : '—'}/año{e && (e.result.benefit ?? 0) < 0 ? ' (negativo)' : ''}. {s.escalateReason}
            </Note>
          );
        })}
      </Card>

      <div className="grid two">
        <Card title={`Paso a paso · ${sel.treatment.equipo} · ${sel.treatment.modo}`} scope={`${sel.treatment.accion} · estimación anual`}>
          <dl className="fact">
            <dt>H0</dt>
            <dd className="tab">
              {fmtNum(res.H0, 1)} h/año <Badge variant="calculo" />
              <div className="muted small">Σ Downtime_h de {sel.base.avisos} avisos cerrados (CSV 00, cohorte 2025, mismo equipo y modo)</div>
            </dd>
            <dt>C0</dt>
            <dd className="tab">
              {fmtClp(res.C0)}/año <Badge variant="calculo" />
              <div className="muted small">Σ Costo_total_CLP directo de las mismas filas</div>
            </dd>
            <dt>H1</dt>
            <dd className="tab">
              H0 × (1 − rf) × (1 − rd) = {fmtNum(res.H0, 1)} × {fmtNum(1 - (a.rf ?? NaN), 4)} × {fmtNum(1 - (a.rd ?? NaN), 4)} = <strong>{res.H1 === null ? 'No estimable' : `${fmtNum(res.H1, 6)} h/año`}</strong>
            </dd>
            <dt>L0</dt>
            <dd className="tab">
              C0 + s × H0 × m = {fmtInt(res.C0)} + {fmtNum(a.s, 4)} × {fmtNum(res.H0, 1)} × {fmtInt(a.m)} = <strong>{res.L0 === null ? 'No estimable' : fmtClp(res.L0, 2)}</strong>
            </dd>
            <dt>L1</dt>
            <dd className="tab">
              C0 × (1 − rf) + s × H1 × m = <strong>{res.L1 === null ? 'No estimable' : fmtClp(res.L1, 2)}</strong>
            </dd>
            <dt>Beneficio</dt>
            <dd>
              L0 − L1 − Ctrat ={' '}
              {res.benefit === null ? (
                <Badge variant="no-estimable" />
              ) : (
                <>
                  <span className="big">{fmtNum(res.benefit, 2)}</span> CLP/año <Badge variant="estimacion" />
                </>
              )}
            </dd>
          </dl>
          {k === `${PILOT.equipo}|${PILOT.modo}` && (
            <Note tone="ctx">
              <Badge variant="decision" /> {ECONOMIA_NOTE.interpretacion} <span className="muted small">(Economia · {ECONOMIA_NOTE.registro})</span>
            </Note>
          )}
          {res.problems.length > 0 && (
            <Note tone="pend">
              <strong>No estimable:</strong> {res.problems.join(' ')}
            </Note>
          )}
          <p className="muted small" style={{ marginTop: 8 }}>
            La pérdida productiva se suma solo en la fracción s de las horas, separada del costo directo C0; no se duplica. Sin redondeo intermedio. Una reducción de frecuencia no implica la misma mejora de disponibilidad.
            {sc?.escalate ? ' La revisión de seguridad o ambiente se mantiene aunque el beneficio sea negativo.' : ''}
          </p>
        </Card>

        <Card
          title="Supuestos editables"
          scope={override ? 'Copia de escenario editada · el original del CSV 06 se conserva' : 'Valores originales del CSV 06'}
          actions={
            <button className="btn" type="button" disabled={!override} onClick={restore}>
              Restaurar originales
            </button>
          }
        >
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Supuestos del tratamiento</caption>
              <thead>
                <tr>
                  <th>Supuesto</th>
                  <th className="num">Original CSV 06</th>
                  <th>Copia de escenario</th>
                </tr>
              </thead>
              <tbody>
                {KEYS.map((f) => {
                  const d = ASSUMPTION_LABELS[f];
                  const o = sel.assumptions[f];
                  const cur = a[f];
                  return (
                    <tr key={f} className={override && cur !== o ? 'sel' : undefined}>
                      <td>
                        {d.label}
                        <div className="muted small">
                          {d.unit} · <code>{d.field}</code>
                        </div>
                      </td>
                      <td className="num">{o === null ? 'Vacío' : d.fraction ? fmtNum(o, 4, true) : fmtInt(o)}</td>
                      <td>
                        <input
                          aria-label={`${d.label} (copia)`}
                          type="number"
                          step={d.fraction ? 0.01 : 1000}
                          min={0}
                          max={d.fraction ? 1 : undefined}
                          value={cur === null ? '' : cur}
                          onChange={(e) => setA(f, e.target.value)}
                          style={{ width: 120 }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            <Badge variant="supuesto" /> Un cero es válido y calcula; un campo vacío impide estimar y se explica. Las fracciones deben estar entre 0 y 1.
          </p>
          
        </Card>
      </div>

      <Card title={`Cascada de pérdidas · ${sel.treatment.equipo} · ${sel.treatment.modo}`} scope={`CLP/año · ${override ? 'copia de escenario editada' : 'supuestos originales del CSV 06'}`} actions={<Badge variant="estimacion" />}>
        {fig ? (
          <>
            <Chart fig={fig} label={`Cascada: L0, reducción, tratamiento, L1 más Ctrat y beneficio neto ${res.benefit !== null ? fmtNum(res.benefit, 0) : ''} CLP por año`} height={340} />
            <p className="muted small">
              Lectura: la pérdida base L0 baja en L0 − L1 por el tratamiento y sube en su costo Ctrat. El beneficio neto es la diferencia entre L0 y L1 + Ctrat. Es una estimación con los supuestos rf, rd, s y m; no es una mejora observada.
            </p>
          </>
        ) : (
          <div className="empty">Cascada no estimable: {res.problems.join(' ') || 'faltan supuestos.'}</div>
        )}
      </Card>

      <Card title="Fichas de seguimiento" scope={`Activo piloto ${PILOT.equipo} · metas propuestas separadas de mediciones reales`}>
        <div className="grid two">
          {FOLLOW_UP.map((f) => {
            const efecto = f.id === 'efecto';
            const fmtX = (x: number | string) => (typeof x === 'number' ? fmtNum(x, 3, true) : x);
            const linea = efecto
              ? `${pilotRes ? `${fmtNum(pilotRes.H0, 1)} h/año calculadas (H0, ${pilotEcon?.base.avisos} aviso(s) de ${PILOT.equipo} · ${PILOT.modo})` : 'No estimable'} · Excel: ${fmtX(f.lineaBaseExcel)}`
              : String(f.lineaBaseExcel);
            const meta = efecto
              ? `${pilotRes?.H1 !== null && pilotRes?.H1 !== undefined ? `${fmtNum(pilotRes.H1, 3)} h/año (H1 con supuestos ${pilotOv ? 'editados' : 'CSV 06'})` : 'No estimable'} · Excel: ${fmtX(f.metaExcel)}`
              : String(f.metaExcel);
            return (
              <section key={f.id} className="card" style={{ padding: 16 }} aria-label={f.titulo}>
                <h3 style={{ marginBottom: 4 }}>{f.titulo}</h3>
                <div className="muted small" style={{ marginBottom: 8 }}>
                  <Badge variant="decision">Decisión validada del Excel</Badge> {origenTexto(f.origen)}
                </div>
                <dl className="fact">
                  <dt>Fórmula</dt>
                  <dd>{f.formula}</dd>
                  <dt>Fuente</dt>
                  <dd>{f.fuente}</dd>
                  <dt>Unidad</dt>
                  <dd>{f.unidad}</dd>
                  <dt>Línea base</dt>
                  <dd className="tab">
                    {linea} {efecto && <Badge variant="calculo" />}
                  </dd>
                  <dt>Meta propuesta</dt>
                  <dd className="tab">
                    {meta} <Badge variant="decision" />
                  </dd>
                  <dt>Responsable</dt>
                  <dd>{f.responsable}</dd>
                  <dt>Plazo</dt>
                  <dd>{f.plazo}</dd>
                  <dt>Frecuencia</dt>
                  <dd>{f.frecuencia}</dd>
                  <dt>Ante desvíos</dt>
                  <dd>{f.accionDesvio}</dd>
                  <dt>Medición real</dt>
                  <dd>
                    <Badge variant="sin-ejecucion" />
                  </dd>
                </dl>
              </section>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
