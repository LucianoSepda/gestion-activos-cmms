import { Pin } from 'lucide-react';
import type { Ctx } from '../context';
import { Badge, Note, RISK_VARIANT } from '../ui';
import { FOLLOW_UP, PILOT, RCM_ROUTES } from '../../core/caseDecisions';
import { checkSchedule } from '../../core/planning';
import { fmtInt, fmtNum } from '../../core/format';

/** Datos del activo del grupo calculados desde el motor (no dependen de los filtros). */
export function pilotSummary(ctx: Ctx) {
  const { engine, project } = ctx;
  const scen = engine.scenarios.find((s) => s.equipo === PILOT.equipo && s.modo === PILOT.modo) ?? null;
  const top = [...engine.scenarios].sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1))[0] ?? null;
  const econ = engine.economics.find((e) => e.treatment.equipo === PILOT.equipo && e.treatment.modo === PILOT.modo) ?? null;
  const override = project.econOverrides[`${PILOT.equipo}|${PILOT.modo}`];
  const asset = engine.assets?.find((a) => a.equipo === PILOT.equipo) ?? null;
  const order = engine.orders?.find((o) => o.ot === PILOT.ot) ?? null;
  const sched = engine.orders && engine.capacity ? checkSchedule(engine.orders, engine.capacity, project.schedule) : null;
  const entry = sched?.entries.find((e) => e.ot === PILOT.ot) ?? null;
  const plan = project.schedule.find((e) => e.ot === PILOT.ot) ?? null;
  const linked = RCM_ROUTES.filter((r) => r.ot).map((r) => ({ route: r, plan: project.schedule.find((e) => e.ot === r.ot) ?? null }));
  const pilot = engine.pilots.find((p) => p.equipo === PILOT.equipo) ?? null;
  return { scen, top, econ, override, asset, order, sched, entry, plan, linked, pilot, baseH: econ?.result.H0 ?? null, metaH: econ?.result.H1 ?? null };
}

/** Ficha principal del Resumen según P07: problema, activo, fundamento, restricción y verificación. */
export function Intervencion({ ctx, onFundamento }: { ctx: Ctx; onFundamento: () => void }) {
  const ps = pilotSummary(ctx);
  const { plant } = ctx;
  const leader = plant?.paretos.frecuencia.rows[0];
  const leaderEq = leader ? new Set(plant!.stats.find((s) => s.modo === leader.modo)!.records.map((r) => r.equipo)).size : 0;
  const benefit = ps.econ ? ps.econ.result.benefit : null;

  return (
    <section className="card interv" aria-labelledby="interv">
      <div className="interv-pin">
        <Pin size={14} aria-hidden="true" />
        Activo fijo del Excel del grupo · no cambia con filtros
      </div>
      <div className="card-head">
        <h2 id="interv">Intervención propuesta</h2>
        <button className="btn primary" type="button" onClick={onFundamento} disabled={!ctx.caseApplies}>
          Ver fundamento
        </button>
      </div>
      {!ctx.caseApplies ? (
        <Note tone="pend">Las fuentes cargadas no contienen {PILOT.equipo}. Las decisiones del Excel del grupo no se aplican a otros activos.</Note>
      ) : (
        <ol className="blocks">
          <li>
            <span className="blk-n">1</span>
            <div>
              <div className="blk-t">Problema</div>
              <p className="small">
                En planta lidera «{leader?.modo ?? '—'}» ({fmtInt(leader?.value)} avisos en {leaderEq} equipos). El mayor riesgo calculado es {ps.top?.equipo} · {ps.top?.modo} ({ps.top?.risk ?? '—'}), pero {PILOT.equipo} tiene
                seguridad {ps.scen?.seg ?? '—'}: consecuencia potencialmente fatal.
              </p>
            </div>
          </li>
          <li>
            <span className="blk-n">2</span>
            <div>
              <div className="blk-t">Activo</div>
              <p>
                <strong>{PILOT.equipo}</strong> · {PILOT.modo} <span className="muted small">({RCM_ROUTES.map((r) => r.id).join(', ')})</span>
              </p>
              <p className="muted small">
                {ps.asset?.familia} · {ps.asset?.area} · A/B/C maestro {ps.asset?.abc} · {ps.asset?.redundancia}
              </p>
            </div>
          </li>
          <li>
            <span className="blk-n">3</span>
            <div>
              <div className="blk-t">Fundamento</div>
              <div className="decision">
                <div>
                  <div className="lbl">Riesgo</div>
                  {ps.scen?.risk !== null && ps.scen?.risk !== undefined ? (
                    <div className="row">
                      <span className="big">{ps.scen.risk}</span>
                      <Badge variant={RISK_VARIANT[ps.scen.clase!]} />
                    </div>
                  ) : (
                    <Badge variant="no-estimable" />
                  )}
                  <div className="muted small">
                    F{ps.scen?.freq ?? '—'} × S{ps.scen?.maxSev ?? '—'} · {ps.scen?.events ?? '—'} eventos 2025
                  </div>
                </div>
                <div>
                  <div className="lbl">Beneficio neto anual</div>
                  {benefit !== null && benefit !== undefined ? (
                    <>
                      <span className="big">{fmtNum(benefit / 1e6, 2)}</span> <span className="muted">M CLP/año</span>
                      <div>
                        <Badge variant="estimacion" />
                      </div>
                      {benefit < 0 && <div className="small muted">Negativo: no reemplaza el escalamiento.</div>}
                    </>
                  ) : (
                    <Badge variant="no-estimable" />
                  )}
                </div>
              </div>
              {ps.scen?.escalate && (
                <div style={{ marginTop: 6 }}>
                  <Badge variant="escalar" />
                </div>
              )}
              {ps.scen && (
                <p className="prioridad small">
                  <strong>Prioridad:</strong> seguridad = {ps.scen.seg ?? '—'} exige escalar {PILOT.equipo} a revisión técnica
                  {benefit !== null && benefit !== undefined && benefit < 0 ? `, aunque el beneficio neto estimado sea negativo (${fmtNum(benefit / 1e6, 2)} M CLP/año).` : '.'}
                </p>
              )}
            </div>
          </li>
          <li>
            <span className="blk-n">4</span>
            <div>
              <div className="blk-t">Restricción</div>
              <ul className="plain small">
                {ps.linked.map(({ route, plan }) => (
                  <li key={route.id}>
                    {route.ot} · {route.id}: {plan ? `${plan.status.toLowerCase()} — ${plan.motivo}` : 'sin programa'} Política: {route.politica.toLowerCase()}.
                  </li>
                ))}
              </ul>
              <Badge variant="decision">Decisión validada del Excel</Badge>
            </div>
          </li>
          <li>
            <span className="blk-n">5</span>
            <div>
              <div className="blk-t">Cómo se verificará</div>
              <p className="small">
                {FOLLOW_UP[0]?.titulo.replace(/^Efecto · /, '')}: {fmtNum(ps.baseH, 1)} → meta {fmtNum(ps.metaH, 2)} h/año. {FOLLOW_UP[1]?.titulo.replace(/^Ejecución · /, '')}: sin línea base.
              </p>
              <Badge variant="sin-ejecucion" />
            </div>
          </li>
        </ol>
      )}
    </section>
  );
}
