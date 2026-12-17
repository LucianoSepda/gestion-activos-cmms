import type { Ctx, Route } from '../context';
import { Badge, Note, RISK_VARIANT } from '../ui';
import { PILOT, RCM_ROUTES, EXECUTION_STATUS } from '../../core/caseDecisions';
import { fmtClp, fmtInt, fmtNum } from '../../core/format';
import { pilotSummary } from './Intervencion';

export function Fundamento({ ctx, onGo }: { ctx: Ctx; onGo: (r: Route) => void }) {
  const { plant, pumps, engine } = ctx;
  const ps = pilotSummary(ctx);
  if (!plant || !ctx.caseApplies) return <Note tone="pend">Faltan fuentes para reconstruir el fundamento (historial y maestro del piloto).</Note>;

  const leaderF = plant.paretos.frecuencia.rows[0];
  const leaderStat = plant.stats.find((s) => s.modo === leaderF.modo)!;
  const byEq = new Map<string, number>();
  leaderStat.records.forEach((r) => byEq.set(r.equipo, (byEq.get(r.equipo) ?? 0) + 1));
  const maxEq = Math.max(...byEq.values());
  const cavPlantRankF = plant.paretos.frecuencia.rows.findIndex((r) => r.modo === PILOT.modo) + 1;
  const cavPlantPt = plant.jk.points.find((p) => p.modo === PILOT.modo);
  const cavPumpPt = pumps?.jk.points.find((p) => p.modo === PILOT.modo);
  const pilotInd = engine.pilots.find((p) => p.equipo === PILOT.equipo);
  const ranked = [...engine.scenarios].sort((a, b) => (b.risk ?? -1) - (a.risk ?? -1));
  const pilotRank = ranked.findIndex((s) => s.equipo === PILOT.equipo) + 1;
  const econRanked = [...engine.economics].sort((a, b) => (b.result.benefit ?? -Infinity) - (a.result.benefit ?? -Infinity));
  const econRank = econRanked.findIndex((e) => e.treatment.equipo === PILOT.equipo) + 1;
  const topEcon = econRanked[0];
  const m01 = RCM_ROUTES.find((r) => r.id === 'M-01')!;
  const baseRate = pilotInd?.marcha ? (1000 * (pilotInd.scenarioEvents ?? 0)) / pilotInd.marcha : null;
  const rf = ps.econ?.assumptions.rf ?? null;

  return (
    <>
      <Note tone="ctx">
        <strong>Respuesta breve.</strong> El Pareto de planta suma todos los equipos: «{leaderF.modo}» lidera con {fmtInt(leaderStat.avisos)} avisos repartidos en {byEq.size} equipos (máximo {maxEq} en un mismo
        equipo). La intervención se decide por <em>escenario activo‑modo</em>: {PILOT.equipo} · {PILOT.modo} tiene {ps.scen?.events ?? '—'} eventos confirmados en 2025 y riesgo {ps.scen?.risk ?? '—'} ({ps.scen?.clase ?? '—'}),
        el {pilotRank === 1 ? 'mayor' : `n.º ${pilotRank}`} de los {engine.scenarios.length} escenarios piloto; además existe una OT lista ({PILOT.ot}) y un beneficio estimado positivo. Los rankings de un modo en
        toda la planta no se atribuyen íntegramente al piloto.
      </Note>

      <ol className="steps">
        <li>
          <span className="n">1</span>
          <div>
            <h3>Planta: qué problema destaca</h3>
            <p>
              Líder por frecuencia y costo: <strong>{plant.paretos.frecuencia.rows[0].modo}</strong> / <strong>{plant.paretos.costo.rows[0].modo}</strong>. Líder por detención: <strong>{plant.paretos.detencion.rows[0].modo}</strong>.
              Cavitación ocupa el lugar {cavPlantRankF} por frecuencia ({fmtInt(cavPlantPt?.avisos)} avisos, {fmtNum(cavPlantPt?.meanDowntime ?? null, 2)} h/aviso) y queda en «{cavPlantPt?.quadrant}» con cortes de planta N/Q ={' '}
              {fmtNum(plant.jk.cutN, 2)} y D/N = {fmtNum(plant.jk.cutD, 2)}.
            </p>
            <div className="pop">Población: cohorte correctiva cerrada 2025 de toda la planta · {fmtInt(plant.cohort.avisos)} avisos · {plant.stats.length} modos. No depende de los filtros de pantalla.</div>
            <button className="btn link" type="button" onClick={() => onGo('malos-actores')}>
              Abrir Malos actores
            </button>
          </div>
        </li>
        <li>
          <span className="n">2</span>
          <div>
            <h3>Bombas centrífugas: el modo dentro de su familia</h3>
            {pumps && cavPumpPt ? (
              <p>
                En bombas, cavitación suma {fmtInt(cavPumpPt.avisos)} avisos y {fmtNum(cavPumpPt.downtime, 1)} h ({fmtNum(cavPumpPt.meanDowntime, 2)} h/aviso). Con los cortes propios de la familia (N/Q = {fmtNum(pumps.jk.cutN, 2)},
                D/N = {fmtNum(pumps.jk.cutD, 2)}) queda como «{cavPumpPt.quadrant}»: pocas veces, pero con detención larga.
              </p>
            ) : (
              <p className="muted">Sin datos de bombas en esta carga.</p>
            )}
            <div className="pop change">Cambia la población: solo familia «Bomba centrífuga» · {fmtInt(pumps?.cohort.avisos)} avisos · {pumps?.stats.length} modos. Los cortes de planta no se comparan con los de bombas.</div>
          </div>
        </li>
        <li>
          <span className="n">3</span>
          <div>
            <h3>Escenario del activo {PILOT.equipo}</h3>
            <p>
              {ps.scen?.events ?? '—'} eventos confirmados de cavitación en 2025 (incluye abiertos) → nivel de frecuencia {ps.scen?.freq ?? '—'}; severidades S {ps.scen?.seg ?? '—'}, A {ps.scen?.amb ?? '—'}, P {ps.scen?.prod ?? '—'} →
              riesgo {ps.scen?.freq ?? '—'} × {ps.scen?.maxSev ?? '—'} = <strong>{ps.scen?.risk ?? '—'}</strong> {ps.scen?.clase ? <Badge variant={RISK_VARIANT[ps.scen.clase]} /> : '—'}. Clasificación A/B/C del maestro: {ps.scen?.abc}. El equipo
              registra {pilotInd?.events ?? '—'} eventos confirmados de todos los modos (tasa {fmtNum(pilotInd?.rate.value ?? null, 4)} fallas/1.000 h; MTBF {fmtNum(pilotInd?.mtbf.value ?? null, 1)} h).
            </p>
            <div className="pop change">
              Cambia la población: eventos confirmados por ocurrencia (CSV 03) y horas de marcha (CSV 02) del equipo, no avisos cerrados del historial. Por eso {ps.scen?.events ?? '—'} eventos de cavitación no coinciden con los {ps.econ?.base.avisos ?? '—'} avisos
              cerrados del mismo equipo y modo que usa la economía.
            </div>
            <button className="btn link" type="button" onClick={() => onGo('criticidad')}>
              Abrir Criticidad y RCM
            </button>
          </div>
        </li>
        <li>
          <span className="n">4</span>
          <div>
            <h3>Ruta RCM de M-01 · {PILOT.modo}</h3>
            <p>
              {m01.hseo} Consecuencia {m01.consecuencia.toLowerCase()}. {m01.steps.map((s) => `${s.q.split(' · ')[0]} = ${s.answer}`).join('; ')}. Salida: <strong>{m01.salida}</strong>
            </p>
            <p className="small">
              <Badge variant="decision" /> {m01.justificacion} <Badge variant="supuesto" /> S00 contexto operacional, pendiente de validación.
            </p>
            <div className="pop">Hallazgo observado: recurrencia del modo. Hipótesis causal por comprobar: restricción de succión o régimen fuera de diseño.</div>
          </div>
        </li>
        <li>
          <span className="n">5</span>
          <div>
            <h3>Orden de trabajo {PILOT.ot}</h3>
            <p>
              {ps.order?.alcance}. {ps.order ? `${fmtNum(ps.order.tecnicos.status === 'ok' ? ps.order.tecnicos.value : null)} técnicos × ${fmtNum(ps.order.duracion.status === 'ok' ? ps.order.duracion.value : null)} h = ${fmtNum(ps.order.hh.status === 'ok' ? ps.order.hh.value : null)} HH` : ''}; preparación{' '}
              {ps.order?.listo ? 'lista' : 'no lista'}. Estado en el programa: <strong>{ps.plan?.status ?? '—'}</strong>
              {ps.plan?.status === 'Programada' ? ` el ${ps.plan.fecha.split('-').reverse().join('/')} de ${ps.plan.inicio} a ${ps.plan.fin}` : ''}.{' '}
              {ps.entry && (ps.entry.ok ? <Badge tone="ok">Comprobaciones cumplen</Badge> : <Badge tone="crit">Revisar comprobaciones</Badge>)}
            </p>
            <div className="pop change">Cambia la población: cartera de 10 OT (CSV 04) y capacidad de la semana simulada 05–09/01/2026 (CSV 05). Programa simulado · {EXECUTION_STATUS}.</div>
            <button className="btn link" type="button" onClick={() => onGo('planificacion')}>
              Abrir Planificación
            </button>
          </div>
        </li>
        <li>
          <span className="n">6</span>
          <div>
            <h3>Beneficio económico estimado</h3>
            {ps.econ ? (
              <p>
                H0 = {fmtNum(ps.econ.base.H0, 1)} h/año y C0 = {fmtClp(ps.econ.base.C0)} desde {ps.econ.base.avisos} avisos cerrados del equipo y modo. Con rf {fmtNum((ps.econ.assumptions.rf ?? 0) * 100, 0)} %, rd{' '}
                {fmtNum((ps.econ.assumptions.rd ?? 0) * 100, 0)} %, s {fmtNum((ps.econ.assumptions.s ?? 0) * 100, 0)} %, m {fmtClp(ps.econ.assumptions.m)}/h y Ctrat {fmtClp(ps.econ.assumptions.ctrat)}/año: beneficio neto ={' '}
                <strong>{fmtClp(ps.econ.result.benefit, 2)}/año</strong> (estimación). Es el n.º {econRank} de {engine.economics.length}
                {topEcon && topEcon.treatment.equipo !== PILOT.equipo ? `; ${topEcon.treatment.equipo} · ${topEcon.treatment.modo} estima más (${fmtClp(topEcon.result.benefit)}/año), pero con riesgo ${engine.scenarios.find((s) => s.equipo === topEcon.treatment.equipo)?.risk ?? '—'}` : ''}. La economía respalda, no
                reemplaza, la prioridad por riesgo.
              </p>
            ) : (
              <p className="muted">Sin tratamientos (CSV 06) o sin historial: no estimable.</p>
            )}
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
            <p>
              Efecto: recurrencia de cavitación = 1.000 × eventos / horas de marcha. Línea base {fmtNum(baseRate, 4)} eventos/1.000 h; meta propuesta{' '}
              {baseRate !== null && rf !== null ? fmtNum(baseRate * (1 - rf), 4) : '—'} con la misma exposición. Ejecución: OT terminadas y aceptadas / programadas. Mediciones reales: <strong>{EXECUTION_STATUS.toLowerCase()}</strong>.
            </p>
            <div className="pop">Metas propuestas separadas de mediciones reales; una reducción de frecuencia no implica la misma mejora porcentual de disponibilidad.</div>
          </div>
        </li>
      </ol>
      <p className="muted small">Cifras calculadas desde las fuentes cargadas ({ctx.dataLabel}). Las decisiones y supuestos provienen del caso docente y se rotulan como tales.</p>
    </>
  );
}
