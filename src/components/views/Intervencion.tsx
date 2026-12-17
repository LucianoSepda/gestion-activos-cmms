import { Pin } from 'lucide-react';
import type { Ctx } from '../context';
import { Badge, Note, RISK_VARIANT } from '../ui';
import { PILOT, RCM_ROUTES } from '../../core/caseDecisions';
import { checkSchedule } from '../../core/planning';
import { fmtInt, fmtNum } from '../../core/format';

/** Datos del piloto fijo calculados desde el motor (no dependen de los filtros). */
export function pilotSummary(ctx: Ctx) {
  const { engine, project } = ctx;
  const scen = engine.scenarios.find((s) => s.equipo === PILOT.equipo && s.modo === PILOT.modo) ?? null;
  const econ = engine.economics.find((e) => e.treatment.equipo === PILOT.equipo && e.treatment.modo === PILOT.modo) ?? null;
  const asset = engine.assets?.find((a) => a.equipo === PILOT.equipo) ?? null;
  const order = engine.orders?.find((o) => o.ot === PILOT.ot) ?? null;
  const sched = engine.orders && engine.capacity ? checkSchedule(engine.orders, engine.capacity, project.schedule) : null;
  const entry = sched?.entries.find((e) => e.ot === PILOT.ot) ?? null;
  const plan = project.schedule.find((e) => e.ot === PILOT.ot) ?? null;
  const pilot = engine.pilots.find((p) => p.equipo === PILOT.equipo) ?? null;
  const rf = (project.econOverrides[`${PILOT.equipo}|${PILOT.modo}`] ?? econ?.assumptions)?.rf ?? null;
  const baseRate = pilot?.marcha && pilot.scenarioEvents !== null ? (1000 * pilot.scenarioEvents) / pilot.marcha : null;
  return { scen, econ, asset, order, sched, entry, plan, pilot, rf, baseRate };
}

const fdate = (iso: string) => iso.split('-').reverse().join('/');

/** Ficha principal del Resumen, organizada según P07: problema, activo, fundamento, restricción y verificación. */
export function Intervencion({ ctx, onFundamento }: { ctx: Ctx; onFundamento: () => void }) {
  const ps = pilotSummary(ctx);
  const { plant, pumps } = ctx;
  const leader = plant?.paretos.frecuencia.rows[0];
  const leaderEq = leader ? new Set(plant!.stats.find((s) => s.modo === leader.modo)!.records.map((r) => r.equipo)).size : 0;
  const cavPump = pumps?.jk.points.find((p) => p.modo === PILOT.modo);
  const m01 = RCM_ROUTES.find((r) => r.id === PILOT.fmecaId)!;
  const meta = ps.baseRate !== null && ps.rf !== null ? ps.baseRate * (1 - ps.rf) : null;

  return (
    <section className="card interv" aria-labelledby="interv">
      <div className="interv-pin">
        <Pin size={14} aria-hidden="true" />
        Piloto fijo del caso docente · no cambia con filtros
      </div>
      <div className="card-head">
        <h2 id="interv">Intervención propuesta</h2>
        <button className="btn primary" type="button" onClick={onFundamento} disabled={!ctx.caseApplies}>
          Ver fundamento
        </button>
      </div>
      {!ctx.caseApplies ? (
        <Note tone="pend">Las fuentes cargadas no contienen el activo piloto {PILOT.equipo}. Las decisiones del caso docente no se aplican a otros activos.</Note>
      ) : (
        <ol className="blocks">
          <li>
            <span className="blk-n">1</span>
            <div>
              <div className="blk-t">Problema</div>
              <p className="small">
                En planta lidera «{leader?.modo ?? '—'}» ({fmtInt(leader?.value)} avisos en {leaderEq} equipos). En bombas, {PILOT.modo.toLowerCase()} queda «{cavPump?.quadrant ?? '—'}»: {fmtNum(cavPump?.meanDowntime ?? null, 2)} h/aviso frente al
                corte {fmtNum(pumps?.jk.cutD ?? null, 2)}.
              </p>
            </div>
          </li>
          <li>
            <span className="blk-n">2</span>
            <div>
              <div className="blk-t">Activo</div>
              <p>
                <strong>{PILOT.equipo}</strong> · {PILOT.modo} <span className="muted small">(ID {PILOT.fmecaId})</span>
              </p>
              <p className="muted small">
                {ps.asset?.familia} · {ps.asset?.area} · A/B/C maestro {ps.asset?.abc}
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
                  {ps.econ?.result.benefit !== null && ps.econ?.result.benefit !== undefined ? (
                    <>
                      <span className="big">{fmtNum(ps.econ.result.benefit / 1e6, 2)}</span> <span className="muted">M CLP/año</span>
                      <div>
                        <Badge variant="estimacion" />
                      </div>
                    </>
                  ) : (
                    <Badge variant="no-estimable" />
                  )}
                </div>
              </div>
            </div>
          </li>
          <li>
            <span className="blk-n">4</span>
            <div>
              <div className="blk-t">Restricción</div>
              <p className="small">
                {PILOT.ot}: {ps.plan?.status === 'Programada' ? `única ventana ${fdate(ps.plan.fecha)} ${ps.plan.inicio}–${ps.plan.fin}, ${ps.order?.tecnicos.status === 'ok' ? ps.order.tecnicos.value : '—'} técnicos; difiere TF-02.` : `${ps.plan?.status?.toLowerCase() ?? 'sin programa'}.`}{' '}
                RCM: {m01.salida.split('.')[0].toLowerCase()}; el cambio requiere ingeniería. <Badge variant="decision" />
              </p>
            </div>
          </li>
          <li>
            <span className="blk-n">5</span>
            <div>
              <div className="blk-t">Cómo se verificará</div>
              <p className="small">
                Recurrencia de cavitación {fmtNum(ps.baseRate, 2)} → meta {fmtNum(meta, 2)} eventos/1.000 h de marcha. Cumplimiento de OT con aceptación.
              </p>
              <Badge variant="sin-ejecucion" />
            </div>
          </li>
        </ol>
      )}
    </section>
  );
}
