import type { Ctx, Route } from '../context';
import { Badge, Note, RISK_VARIANT } from '../ui';
import { DIAGNOSTICO, ECONOMIA_NOTE, EXECUTION_STATUS, FOLLOW_UP, PILOT, RCM_ROUTES, origenTexto } from '../../core/caseDecisions';
import { fmtClp, fmtInt, fmtNum } from '../../core/format';
import { pilotSummary } from './Intervencion';

export const FUNDAMENTO_PREGUNTA = '¿Por qué intervenir este compresor si otro modo lidera el Pareto de planta y otro escenario tiene más riesgo?';

export function Fundamento({ ctx, onGo }: { ctx: Ctx; onGo: (r: Route) => void }) {
  const { plant, pumps, engine } = ctx;
  const ps = pilotSummary(ctx);
  if (!plant || !ctx.caseApplies) return <Note tone="pend">Faltan fuentes para reconstruir el fundamento (historial y maestro del activo).</Note>;

  const leaderF = plant.paretos.frecuencia.rows[0];
  const leaderStat = plant.stats.find((s) => s.modo === leaderF.modo)!;
  const byEq = new Map<string, number>();
  leaderStat.records.forEach((r) => byEq.set(r.equipo, (byEq.get(r.equipo) ?? 0) + 1));
  const maxEq = Math.max(...byEq.values());
  const cav = pumps?.jk.points.find((p) => p.modo === 'Cavitación');
  const cavTop = pumps
    ? [...new Set(pumps.cohort.closed.filter((r) => r.modo === 'Cavitación').map((r) => r.equipo))]
        .map((e) => ({ e, n: new Set(pumps.cohort.closed.filter((r) => r.modo === 'Cavitación' && r.equipo === e).map((r) => r.aviso)).size }))
        .sort((a, b) => b.n - a.n)[0]
    : null;
  const ranked = [...engine.scenarios].sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1));
  const pilotRank = ranked.findIndex((s) => s.equipo === PILOT.equipo) + 1;
  const pilotModePt = plant.jk.points.find((p) => p.modo === PILOT.modo);
  const econTop = [...engine.economics].sort((a, b) => (b.result.benefit ?? -Infinity) - (a.result.benefit ?? -Infinity))[0];
  const benefit = ps.econ?.result.benefit ?? null;

  return (
    <>
      <Note tone="ctx">
        <strong>Respuesta breve.</strong> El Pareto de planta suma todos los equipos: «{leaderF.modo}» lidera con {fmtInt(leaderStat.avisos)} avisos repartidos en {byEq.size} equipos (máximo {maxEq} en uno). El escenario de mayor
        riesgo calculado es {ranked[0]?.equipo} · {ranked[0]?.modo} ({ranked[0]?.risk}, {ranked[0]?.clase}). El equipo dirige la intervención a {PILOT.equipo} · {PILOT.modo} porque su seguridad es {ps.scen?.seg}: la regla de
        escalamiento exige revisión técnica aunque su riesgo sea {ps.scen?.risk} (n.º {pilotRank} de {engine.scenarios.length}), tenga {ps.scen?.events} eventos confirmados, sus OT estén retenidas y el beneficio estimado sea{' '}
        {benefit !== null ? `${benefit < 0 ? 'negativo' : 'positivo'} (${fmtClp(benefit)}/año)` : 'no estimable'}.
      </Note>

      <ol className="steps">
        <li>
          <span className="n">1</span>
          <div>
            <h3>Planta: qué problema destaca</h3>
            <p>
              Líder por frecuencia y costo: <strong>{plant.paretos.frecuencia.rows[0].modo}</strong> / <strong>{plant.paretos.costo.rows[0].modo}</strong>. Líder por detención: <strong>{plant.paretos.detencion.rows[0].modo}</strong>. «
              {PILOT.modo}» suma {fmtInt(pilotModePt?.avisos)} avisos en toda la planta ({pilotModePt?.quadrant}).
            </p>
            <div className="pop">
              Población: cohorte correctiva cerrada 2025 de toda la planta · {fmtInt(plant.cohort.avisos)} avisos · {plant.stats.length} modos. Cortes N/Q = {fmtNum(plant.jk.cutN, 2)} y D/N = {fmtNum(plant.jk.cutD, 2)}.
            </div>
            <button className="btn link" type="button" onClick={() => onGo('malos-actores')}>
              Abrir Malos actores
            </button>
          </div>
        </li>
        <li>
          <span className="n">2</span>
          <div>
            <h3>Bombas: los modos que el equipo investigó primero</h3>
            {cav && pumps ? (
              <p>
                En bombas, cavitación es «{cav.quadrant}»: {fmtInt(cav.avisos)} avisos y {fmtNum(cav.meanDowntime, 2)} h/aviso frente al corte {fmtNum(pumps.jk.cutD, 2)}; {cavTop?.e} concentra {cavTop?.n} de esos avisos.
              </p>
            ) : (
              <p className="muted">Sin datos de bombas en esta carga.</p>
            )}
            <div className="pop change">
              Cambia la población: solo familia «Bomba centrífuga» · {fmtInt(pumps?.cohort.avisos)} avisos · cortes propios (N/Q = {fmtNum(pumps?.jk.cutN ?? null, 2)}).
            </div>
          </div>
        </li>
        <li>
          <span className="n">3</span>
          <div>
            <h3>Matriz de riesgo: transición al escenario de seguridad</h3>
            <ul className="plain small">
              {ranked.map((s) => (
                <li key={s.equipo}>
                  {s.equipo} · {s.modo}: riesgo {s.risk ?? '—'} {s.clase && <Badge variant={RISK_VARIANT[s.clase]} />} {s.escalate && <Badge variant="escalar" />}
                </li>
              ))}
            </ul>
            <p>
              {PILOT.equipo}: {ps.scen?.events} eventos 2025 → frecuencia {ps.scen?.freq}; severidades S {ps.scen?.seg}, A {ps.scen?.amb}, P {ps.scen?.prod}. {ps.scen?.escalateReason}
            </p>
            <div className="pop change">Cambia la población: eventos confirmados por ocurrencia (CSV 03) y severidades del maestro (CSV 01) de los seis escenarios piloto, no avisos del historial.</div>
            <button className="btn link" type="button" onClick={() => onGo('criticidad')}>
              Abrir Criticidad y RCM
            </button>
          </div>
        </li>
        <li>
          <span className="n">4</span>
          <div>
            <h3>FMECA y rutas RCM</h3>
            <ul className="plain">
              {RCM_ROUTES.map((r) => (
                <li key={r.id}>
                  <strong>{r.id}</strong> · {r.modo}: consecuencia {r.consecuencia}; {r.ruta} → <strong>{r.politica}</strong>. <span className="muted small">({origenTexto(r.origen)})</span>
                </li>
              ))}
            </ul>
            <p className="small">
              <Badge variant="decision">Decisión validada del Excel</Badge> <Badge variant="supuesto">Datos pendientes en Decision_RCM</Badge>
            </p>
          </div>
        </li>
        <li>
          <span className="n">5</span>
          <div>
            <h3>Órdenes de trabajo</h3>
            <ul className="plain">
              {ps.linked.map(({ route, plan }) => (
                <li key={route.id}>
                  {route.ot} ({route.id}): <strong>{plan?.status ?? '—'}</strong> — {plan?.motivo} {plan?.accion}
                </li>
              ))}
            </ul>
            <p className="small">El escalamiento se mantiene aunque las OT no estén listas: la condición de seguridad no depende de su programación.</p>
            <div className="pop change">Cambia la población: cartera de 10 OT (CSV 04) y capacidad de la semana simulada 05–09/01/2026 (CSV 05). Programa simulado · {EXECUTION_STATUS}.</div>
            <button className="btn link" type="button" onClick={() => onGo('planificacion')}>
              Abrir Planificación
            </button>
          </div>
        </li>
        <li>
          <span className="n">6</span>
          <div>
            <h3>Economía estimada</h3>
            {ps.econ ? (
              <p>
                H0 = {fmtNum(ps.econ.base.H0, 1)} h/año y C0 = {fmtClp(ps.econ.base.C0)} desde {ps.econ.base.avisos} aviso(s) cerrado(s) del equipo y modo. Beneficio neto = <strong>{fmtClp(benefit, 2)}/año</strong> (estimación).
                {econTop && econTop.treatment.equipo !== PILOT.equipo ? ` El mayor beneficio estimado es ${econTop.treatment.equipo} · ${econTop.treatment.modo} (${fmtClp(econTop.result.benefit)}/año).` : ''}
              </p>
            ) : (
              <p className="muted">Sin tratamientos (CSV 06) o sin historial: no estimable.</p>
            )}
            <p className="small">
              <Badge variant="decision" /> {ECONOMIA_NOTE.interpretacion}
            </p>
            <div className="pop change">Cambia la población: avisos cerrados del mismo equipo y modo (cohorte, sin filtros) y supuestos del CSV 06.</div>
            <button className="btn link" type="button" onClick={() => onGo('economia')}>
              Abrir Economía
            </button>
          </div>
        </li>
        <li>
          <span className="n">7</span>
          <div>
            <h3>Seguimiento</h3>
            <ul className="plain">
              {FOLLOW_UP.map((f) => (
                <li key={f.id}>
                  {f.titulo}: {f.formula}
                </li>
              ))}
            </ul>
            <p>
              Línea base calculada {fmtNum(ps.baseH, 1)} h/año → meta {fmtNum(ps.metaH, 3)} h/año. Mediciones reales: <strong>{EXECUTION_STATUS.toLowerCase()}</strong>.
            </p>
            <div className="pop">Metas propuestas separadas de mediciones reales.</div>
          </div>
        </li>
      </ol>
      <details>
        <summary>Diagnóstico registrado por el equipo (hoja Diagnostico)</summary>
        <dl className="fact small">
          {DIAGNOSTICO.map((d) => (
            <div key={d.fila} style={{ display: 'contents' }}>
              <dt>{d.pregunta}</dt>
              <dd>{d.respuesta}</dd>
            </div>
          ))}
        </dl>
      </details>
      <p className="muted small">Cifras calculadas desde las fuentes cargadas ({ctx.dataLabel}). Las decisiones provienen del Excel validado del grupo y se rotulan como tales.</p>
    </>
  );
}
