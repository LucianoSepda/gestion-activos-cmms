import { useState } from 'react';
import { PencilLine } from 'lucide-react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, RISK_VARIANT } from '../ui';
import { riskClass, type RiskClass } from '../../core/criticality';
import { ASSUMPTIONS_S, FMECA_DEFAULT, PILOT, RCM_ROUTES, RCM_TREE_STATUS, type FmecaCard } from '../../core/caseDecisions';

const CELL_BG: Record<RiskClass, string> = { Bajo: 'var(--risk-bajo)', Medio: 'var(--risk-medio)', Alto: 'var(--risk-alto)', Crítico: 'var(--risk-critico)' };

const FIELDS: { key: keyof FmecaCard; label: string; area?: boolean; source?: boolean }[] = [
  { key: 'funcion', label: 'Función', source: true },
  { key: 'estandar', label: 'Estándar de desempeño', source: true },
  { key: 'fallaFuncional', label: 'Falla funcional', area: true },
  { key: 'modo', label: 'Modo de falla' },
  { key: 'efecto', label: 'Efecto', area: true },
  { key: 'consecuencia', label: 'Consecuencia', area: true },
  { key: 'controles', label: 'Controles actuales', area: true },
  { key: 'evidencia', label: 'Evidencia', area: true },
  { key: 'incertidumbre', label: 'Incertidumbre / hipótesis', area: true },
];

export function Criticidad({ ctx }: { ctx: Ctx }) {
  const { engine, project } = ctx;
  const [sel, setSel] = useState('M-01');
  const asset = engine.assets?.find((a) => a.equipo === PILOT.equipo);
  const card = project.fmeca.find((c) => c.id === sel)!;
  const orig = FMECA_DEFAULT.find((c) => c.id === sel)!;
  const route = RCM_ROUTES.find((r) => r.id === sel)!;
  const setField = (k: keyof FmecaCard, v: string) => ctx.update((p) => ({ ...p, fmeca: p.fmeca.map((c) => (c.id === sel ? { ...c, [k]: v } : c)) }));
  const edited = FIELDS.some((f) => !f.source && card[f.key] !== orig[f.key]);
  const pilotSc = engine.scenarios.find((s) => s.equipo === PILOT.equipo && s.modo === PILOT.modo);
  const modeEvents = (modo: string) => (engine.failures ? engine.failures.filter((f) => f.equipo === PILOT.equipo && f.modo === modo && f.ocurrencia.status === 'ok' && f.ocurrencia.value >= Date.UTC(2025, 0, 1) && f.ocurrencia.value < Date.UTC(2026, 0, 1)).length : null);
  const modeAvisos = (modo: string) => (engine.cohort ? new Set(engine.cohort.closed.filter((r) => r.equipo === PILOT.equipo && r.modo === modo).map((r) => r.aviso)).size : null);

  return (
    <div className="stack">
      <div className="grid two">
        <Card title="Matriz de riesgo 5 × 5" scope="Seis escenarios piloto · CSV 01 y eventos 2025 del CSV 03 · no depende de los filtros">
          {engine.scenarios.length === 0 ? (
            <div className="empty">Falta el maestro (CSV 01).</div>
          ) : (
            <>
              <div className="matrix" role="table" aria-label="Matriz de riesgo: filas severidad máxima, columnas nivel de frecuencia">
                {[5, 4, 3, 2, 1].map((sev) => (
                  <Row key={sev} sev={sev} ctx={ctx} />
                ))}
                <div className="axis" />
                {[1, 2, 3, 4, 5].map((f) => (
                  <div key={f} className="axis">
                    F{f}
                  </div>
                ))}
              </div>
              <p className="muted small" style={{ marginTop: 8 }}>
                Filas: severidad máxima (S, A, P). Columnas: nivel de frecuencia. Clases: 1–4 Bajo, 5–9 Medio, 10–15 Alto, 16–25 Crítico. Marco grueso: piloto {PILOT.equipo}.
              </p>
            </>
          )}
        </Card>
        <Card title="Lectura de la matriz" scope="Cálculo y decisión separados">
          <dl className="fact">
            <dt>Frecuencia</dt>
            <dd>Eventos confirmados 2025 del mismo equipo y modo (incluye abiertos): 0→1, 1→2, 2→3, 3–4→4, ≥5→5.</dd>
            <dt>Riesgo</dt>
            <dd>Nivel de frecuencia × máx(seguridad, ambiente, producción).</dd>
            <dt>Escalamiento</dt>
            <dd>Seguridad o ambiente = 5 escala siempre, aunque la OT esté retenida o el beneficio sea negativo.</dd>
            <dt>A/B/C</dt>
            <dd>Clasificación original del maestro, conservada por separado; no se recalcula.</dd>
          </dl>
          {pilotSc && (
            <Note tone="ctx">
              {PILOT.equipo} es «{pilotSc.abc}» en el maestro, pero su escenario de {PILOT.modo.toLowerCase()} alcanza riesgo {pilotSc.risk} ({pilotSc.clase}) por recurrencia y afectación operacional.
            </Note>
          )}
          {engine.scenarios.filter((s) => s.escalate).map((s) => (
            <Note key={s.equipo} tone="crit">
              <strong>Escalar: {s.equipo} · {s.modo}.</strong> {s.escalateReason}
            </Note>
          ))}
        </Card>
      </div>

      <Card title="Escenarios piloto" scope="Equipo + modo del escenario (CSV 01) · eventos por ocurrencia 2025 (CSV 03)">
        <DataTable
          rows={engine.scenarios}
          rowKey={(s) => s.equipo}
          selected={(s) => s.equipo === PILOT.equipo}
          file="escenarios_criticidad.csv"
          caption="Escenarios"
          cols={[
            { key: 'e', label: 'Equipo', nowrap: true, render: (s) => s.equipo },
            { key: 'm', label: 'Modo del escenario', minWidth: 170, render: (s) => s.modo },
            { key: 'abc', label: 'A/B/C maestro', render: (s) => s.abc },
            { key: 'ev', label: 'Eventos 2025', num: true, render: (s) => s.events ?? 'No estimable', csv: (s) => s.events },
            { key: 'f', label: 'Frecuencia', num: true, render: (s) => s.freq ?? '—' },
            { key: 's', label: 'Seguridad', num: true, render: (s) => s.seg ?? '—' },
            { key: 'a', label: 'Ambiente', num: true, render: (s) => s.amb ?? '—' },
            { key: 'p', label: 'Producción', num: true, render: (s) => s.prod ?? '—' },
            { key: 'r', label: 'Riesgo', num: true, render: (s) => s.risk ?? 'No estimable', csv: (s) => s.risk },
            { key: 'c', label: 'Clase', nowrap: true, render: (s) => (s.clase ? <Badge variant={RISK_VARIANT[s.clase]} /> : '—'), csv: (s) => s.clase },
            { key: 'x', label: 'Escalamiento', nowrap: true, render: (s) => (s.escalate ? <Badge variant="escalar" /> : 'Sin escalamiento automático'), csv: (s) => (s.escalate ? 'Escalar a revisión técnica' : 'Sin escalamiento automático') },
          ]}
        />
      </Card>

      <Card
        title={`FMECA y RCM · ${PILOT.equipo}`}
        scope="Dos modos del mismo activo · fichas editables en el proyecto · decisiones propuestas del caso docente"
        actions={
          <div className="seg" role="group" aria-label="ID FMECA">
            {project.fmeca.map((c) => (
              <button key={c.id} type="button" aria-pressed={sel === c.id} onClick={() => setSel(c.id)}>
                {c.id} · {c.modo}
              </button>
            ))}
          </div>
        }
      >
        {!ctx.caseApplies && <Note tone="pend">El maestro cargado no contiene {PILOT.equipo}: estas fichas no se aplican a otro activo.</Note>}
        <div className="grid two">
          <div>
            <div className="row" style={{ marginBottom: 8 }}>
              <h3>Ficha FMECA {card.id}</h3>
              <span className="spacer" />
              {edited ? <Badge tone="sim" icon={PencilLine}>Editada en el proyecto</Badge> : <Badge tone="neutral">Igual a la propuesta</Badge>}
              <button className="btn" type="button" disabled={!edited} onClick={() => ctx.update((p) => ({ ...p, fmeca: p.fmeca.map((c) => (c.id === sel ? { ...orig } : c)) }))}>
                Restaurar propuesta
              </button>
            </div>
            <fieldset className="group group-fuente">
              <legend>
                <Badge variant="fuente" /> CSV 01 · no editable
              </legend>
              <div className="form-grid">
                <label>ID</label>
                <div style={{ paddingTop: 8 }}>
                  <strong>{card.id}</strong> · {card.equipo}
                </div>
                {FIELDS.filter((f) => f.source).map((f) => (
                  <FieldSource key={f.key} label={f.label} value={f.key === 'funcion' ? asset?.funcion : asset?.estandar} />
                ))}
                <label>Hallazgo observado</label>
                <div style={{ paddingTop: 8 }} className="small">
                  {modeEvents(card.modo) ?? '—'} eventos confirmados 2025 (CSV 03) y {modeAvisos(card.modo) ?? '—'} avisos cerrados del modo en el equipo (CSV 00). <Badge variant="calculo" />
                </div>
              </div>
            </fieldset>
            <fieldset className="group group-decision">
              <legend>
                <Badge variant="decision" /> Decisión del equipo · editable
              </legend>
              <div className="form-grid">
                {FIELDS.filter((f) => !f.source && f.key !== 'incertidumbre').map((f) => (
                  <FieldEdit key={f.key} id={`fm-${f.key}`} label={f.label} area={f.area} value={card[f.key]} onChange={(v) => setField(f.key, v)} />
                ))}
              </div>
            </fieldset>
            <fieldset className="group group-supuesto">
              <legend>
                <Badge variant="supuesto" /> Supuesto pendiente · hipótesis por comprobar
              </legend>
              <div className="form-grid">
                {FIELDS.filter((f) => f.key === 'incertidumbre').map((f) => (
                  <FieldEdit key={f.key} id={`fm-${f.key}`} label={f.label} area={f.area} value={card[f.key]} onChange={(v) => setField(f.key, v)} />
                ))}
              </div>
            </fieldset>
          </div>
          <div>
            <h3 style={{ marginBottom: 8 }}>Ruta RCM {route.id}</h3>
            <Note tone="pend">{RCM_TREE_STATUS}</Note>
            <ol className="flow" aria-label={`Ruta RCM ${route.id}`}>
              <li className="flow-node">
                <div className="flow-k">Efecto (FMECA)</div>
                <div className="small">{card.efecto}</div>
              </li>
              <li className="flow-node node-supuesto">
                <div className="flow-k">Consecuencia</div>
                <div>
                  <strong>{route.consecuencia}</strong> · {route.hseo}
                </div>
                <div className="small muted">
                  Falla múltiple: {route.fallaMultiple} <Badge variant="supuesto">S00</Badge>
                </div>
              </li>
              {route.steps.map((s, i) => (
                <li key={i} className="flow-node node-decision">
                  <div className="flow-k">Pregunta {i + 1}</div>
                  <div>
                    <strong>{s.q}</strong>
                  </div>
                  <div className="flow-answer">
                    <Badge tone={s.answer.startsWith('Sí') ? 'pend' : 'neutral'}>Respuesta: {s.answer}</Badge>
                    <span className="small muted">{s.answer.startsWith('Sí') ? '→ salida' : i < route.steps.length - 1 ? '→ siguiente pregunta' : '→ acción por defecto'}</span>
                  </div>
                  <div className="small muted">{s.justification}</div>
                </li>
              ))}
              <li className={`flow-node flow-out ${route.estado === 'Provisional' ? 'is-prov' : ''}`}>
                <div className="flow-k">Salida</div>
                <div>
                  <strong>{route.salida}</strong>
                </div>
                <div className="small">
                  Estado: {route.estado} · {route.estadoDetalle}
                </div>
              </li>
            </ol>
          </div>
        </div>

        <h3 style={{ margin: '24px 0 8px' }}>Del ID a la acción y el seguimiento</h3>
        <DataTable
          rows={[
            ['ID modo FMECA', route.id],
            ['Política RCM', route.politica],
            ['Acción / tarea', route.tarea],
            ['Intervalo o disparador', route.intervalo],
            ['Base del intervalo', route.baseIntervalo],
            ['Responsable', route.responsable],
            ['Recursos y HH', route.recursos],
            ['Criterio de aceptación', route.aceptacion],
            ['Control / escalamiento', route.escalamiento],
            ['OT', route.ot ? `${route.ot} · ${route.otNota}` : `Sin OT · ${route.otNota}`],
            ['Seguimiento', route.seguimiento],
            ['Factibilidad y evidencia', route.factibilidad],
            ['Justificación', route.justificacion],
            ['Dato pendiente y validación propuesta', route.datoPendiente],
          ]}
          rowKey={(r) => r[0]}
          file={`ruta_rcm_${route.id}.csv`}
          caption="Trazabilidad del ID"
          cols={[
            { key: 'k', label: 'Campo', minWidth: 170, render: (r) => r[0] },
            { key: 'v', label: 'Contenido', minWidth: 360, render: (r) => r[1] },
          ]}
        />
        {route.ot && (
          <p style={{ marginTop: 8 }}>
            <button className="btn link" type="button" onClick={() => ctx.go('planificacion')}>
              Ver la OT {route.ot} en Planificación
            </button>{' '}
            ·{' '}
            <button className="btn link" type="button" onClick={() => ctx.go('economia')}>
              Ver seguimiento y economía
            </button>
          </p>
        )}
      </Card>

      <Card title="Supuestos técnicos S00–S03" scope="Hipótesis del caso docente · no provienen de mediciones">
        <DataTable
          rows={ASSUMPTIONS_S}
          rowKey={(s) => s.id}
          file="supuestos_S00_S03.csv"
          caption="Supuestos"
          cols={[
            { key: 'i', label: 'ID', render: (s) => s.id },
            { key: 'n', label: 'Supuesto', minWidth: 160, render: (s) => s.nombre },
            { key: 'v', label: 'Valor', num: true, render: (s) => s.valor },
            { key: 'u', label: 'Unidad', nowrap: true, render: (s) => s.unidad },
            { key: 'a', label: 'Alcance y validación', minWidth: 320, render: (s) => s.alcance },
            { key: 'e', label: 'Estado', nowrap: true, render: (s) => <Badge variant="pendiente">{s.estado}</Badge>, csv: (s) => s.estado },
          ]}
        />
        <p className="muted small" style={{ marginTop: 8 }}>
          Coherencia M-02: intervalo piloto S03 (8 h) + respuesta S02 (8 h) = 16 h &lt; P-F supuesto S01 (48 h). Solo es válido si S01–S03 se confirman en planta; de lo contrario, volver a O1.
        </p>
      </Card>
    </div>
  );
}

function Row({ sev, ctx }: { sev: number; ctx: Ctx }) {
  return (
    <>
      <div className="axis">S{sev}</div>
      {[1, 2, 3, 4, 5].map((f) => {
        const cls = riskClass(f * sev);
        const here = ctx.engine.scenarios.filter((s) => s.freq === f && s.maxSev === sev);
        return (
          <div key={f} className="cell" style={{ background: CELL_BG[cls] }} role="cell" aria-label={`Frecuencia ${f}, severidad ${sev}, riesgo ${f * sev} ${cls}${here.length ? ': ' + here.map((h) => h.equipo).join(', ') : ''}`}>
            <span className="muted small tab">
              {f * sev} · {cls}
            </span>
            {here.map((h) => (
              <span key={h.equipo} className={`pt ${h.equipo === PILOT.equipo ? 'pilot' : ''}`} title={`${h.equipo} · ${h.modo}`}>
                {h.equipo}
                {h.escalate ? ' !' : ''}
              </span>
            ))}
          </div>
        );
      })}
    </>
  );
}

function FieldSource({ label, value }: { label: string; value?: string }) {
  return (
    <>
      <label>{label}</label>
      <div style={{ paddingTop: 8 }}>
        {value || <Badge tone="pend">Sin dato en CSV 01</Badge>} <Badge variant="fuente" />
      </div>
    </>
  );
}

function FieldEdit({ id, label, value, onChange, area }: { id: string; label: string; value: string; onChange: (v: string) => void; area?: boolean }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      {area ? <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} /> : <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} />}
    </>
  );
}
