import { useState } from 'react';
import { PencilLine } from 'lucide-react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, RISK_VARIANT } from '../ui';
import { riskClass, type RiskClass } from '../../core/criticality';
import { CRITICIDAD_NOTES, DECISIONES_LIBRO, FMECA_DEFAULT, FMECA_NOTE, PENDIENTES, PILOT, RCM_ROUTES, RCM_TREE_STATUS, origenTexto, type FmecaCard } from '../../core/caseDecisions';

const CELL_BG: Record<RiskClass, string> = { Bajo: 'var(--risk-bajo)', Medio: 'var(--risk-medio)', Alto: 'var(--risk-alto)', Crítico: 'var(--risk-critico)' };

const FIELDS: { key: keyof FmecaCard; label: string; area?: boolean; group: 'decision' | 'supuesto' }[] = [
  { key: 'funcionEstandar', label: 'Función y estándar (equipo)', area: true, group: 'decision' },
  { key: 'fallaFuncional', label: 'Falla funcional', area: true, group: 'decision' },
  { key: 'modo', label: 'Modo de falla', group: 'decision' },
  { key: 'efecto', label: 'Efecto', area: true, group: 'decision' },
  { key: 'consecuencia', label: 'Consecuencia', area: true, group: 'decision' },
  { key: 'controles', label: 'Controles actuales', area: true, group: 'decision' },
  { key: 'accion', label: 'Acción', area: true, group: 'decision' },
  { key: 'evidencia', label: 'Evidencia / hipótesis', area: true, group: 'supuesto' },
];

export function Criticidad({ ctx }: { ctx: Ctx }) {
  const { engine, project } = ctx;
  const [sel, setSel] = useState(PILOT.fmecaId);
  const asset = engine.assets?.find((a) => a.equipo === PILOT.equipo);
  const card = project.fmeca.find((c) => c.id === sel)!;
  const orig = FMECA_DEFAULT.find((c) => c.id === sel)!;
  const route = RCM_ROUTES.find((r) => r.id === sel)!;
  const setField = (k: keyof FmecaCard, v: string) => ctx.update((p) => ({ ...p, fmeca: p.fmeca.map((c) => (c.id === sel ? { ...c, [k]: v } : c)) }));
  const edited = FIELDS.some((f) => card[f.key] !== orig[f.key]);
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
                <div role="row" style={{ display: 'contents' }}>
                  <div className="axis" role="columnheader" aria-label="Severidad / frecuencia" />
                  {[1, 2, 3, 4, 5].map((f) => (
                    <div key={f} className="axis" role="columnheader">
                      F{f}
                    </div>
                  ))}
                </div>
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
          {engine.scenarios.filter((x) => x.escalate).map((x) => (
            <Note key={x.equipo} tone="crit">
              <strong>Escalar: {x.equipo} · {x.modo}.</strong> {x.escalateReason}
            </Note>
          ))}
          <h4 style={{ margin: '8px 0 4px' }}>Lectura del equipo</h4>
          {CRITICIDAD_NOTES.map((n) => (
            <Note key={n.fila} tone="ctx">
              <Badge variant="decision" /> {n.texto} <span className="muted small">({origenTexto(n)})</span>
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
        scope={`Dos modos del mismo activo · decisiones validadas del Excel del grupo (${DECISIONES_LIBRO}) · editables como copia`}
        actions={
          <div className="seg" role="group" aria-label="ID FMECA">
            {project.fmeca.map((c) => (
              <button key={c.id} type="button" aria-pressed={sel === c.id} onClick={() => setSel(c.id)}>
                {c.id} · {c.modo.length > 28 ? c.modo.slice(0, 27) + '…' : c.modo}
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
              {edited ? <Badge tone="sim" icon={PencilLine}>Editada en el proyecto</Badge> : <Badge tone="neutral">Igual al Excel</Badge>}
              <button className="btn" type="button" disabled={!edited} onClick={() => ctx.update((p) => ({ ...p, fmeca: p.fmeca.map((c) => (c.id === sel ? { ...orig } : c)) }))}>
                Restaurar del Excel
              </button>
            </div>
            <fieldset className="group group-fuente">
              <legend>
                <Badge variant="fuente" /> CSV 01 y 03 · no editable
              </legend>
              <div className="form-grid">
                <label>ID</label>
                <div style={{ paddingTop: 8 }}>
                  <strong>{card.id}</strong> · {card.equipo}
                </div>
                <FieldSource label="Función (CSV 01)" value={asset?.funcion} />
                <FieldSource label="Estándar (CSV 01)" value={asset?.estandar} />
                <FieldSource label="Consecuencia simulada (CSV 01)" value={asset?.consecuencia} />
                <label>Hallazgo observado</label>
                <div style={{ paddingTop: 8 }} className="small">
                  {modeEvents(card.modo) ?? '—'} eventos confirmados 2025 de «{card.modo}» (CSV 03) y {modeAvisos(card.modo) ?? '—'} avisos cerrados del modo en el equipo (CSV 00). <Badge variant="calculo" />
                </div>
              </div>
            </fieldset>
            <fieldset className="group group-decision">
              <legend>
                <Badge variant="decision" /> Decisión validada del Excel · {origenTexto(orig.origen)} · editable
              </legend>
              <div className="form-grid">
                {FIELDS.filter((f) => f.group === 'decision').map((f) => (
                  <FieldEdit key={f.key} id={`fm-${f.key}`} label={f.label} area={f.area} value={String(card[f.key])} onChange={(v) => setField(f.key, v)} />
                ))}
              </div>
            </fieldset>
            <fieldset className="group group-supuesto">
              <legend>
                <Badge variant="supuesto" /> Evidencia e hipótesis por comprobar
              </legend>
              <div className="form-grid">
                {FIELDS.filter((f) => f.group === 'supuesto').map((f) => (
                  <FieldEdit key={f.key} id={`fm-${f.key}`} label={f.label} area={f.area} value={String(card[f.key])} onChange={(v) => setField(f.key, v)} />
                ))}
              </div>
            </fieldset>
            {FMECA_NOTE.texto && (
              <p className="muted small">
                {FMECA_NOTE.texto} <span className="muted">({origenTexto(FMECA_NOTE)})</span>
              </p>
            )}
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
                <div className="flow-k">Evaluación de consecuencias</div>
                <div>
                  <strong>Consecuencia {route.consecuencia}</strong> · {route.hseo}
                </div>
                <div className="small muted">¿Falla múltiple? {route.fallaMultiple}</div>
              </li>
              {route.steps.map((s, i) => (
                <li key={i} className="flow-node node-decision">
                  <div className="flow-k">Pregunta {s.code || i + 1}</div>
                  <div className="flow-answer">
                    <Badge tone={/^S[ií]/.test(s.answer) ? 'pend' : 'neutral'}>
                      {s.code} · {s.answer}
                    </Badge>
                    <span className="small muted">{/^S[ií]/.test(s.answer) ? '→ salida' : i < route.steps.length - 1 ? '→ siguiente pregunta' : '→ acción por defecto'}</span>
                  </div>
                </li>
              ))}
              {route.alternativa && (
                <li className="flow-node node-supuesto">
                  <div className="flow-k">Rama condicionada</div>
                  <div className="small">{route.alternativa}</div>
                </li>
              )}
              <li className={`flow-node flow-out ${/provisional|pendiente/i.test(route.estado + route.salida) ? 'is-prov' : ''}`}>
                <div className="flow-k">Salida</div>
                <div>
                  <strong>{route.salida}</strong>
                </div>
                <div className="small">Estado: {route.estado}</div>
              </li>
            </ol>
            <p className="small muted" style={{ marginTop: 8 }}>
              Factibilidad y evidencia: {route.factibilidad} <span className="muted">({origenTexto(route.origen)})</span>
            </p>
          </div>
        </div>

        <h3 style={{ margin: '24px 0 8px' }}>Del ID a la acción y el seguimiento</h3>
        <DataTable
          rows={[
            ['ID modo FMECA', route.id, origenTexto(route.origen)],
            ['Ruta registrada', route.ruta, origenTexto(route.origen)],
            ['Política RCM', route.politica, origenTexto(route.origenPlan)],
            ['Tarea / acción', route.tarea, origenTexto(route.origenPlan)],
            ['Intervalo o disparador', route.intervalo, origenTexto(route.origenPlan)],
            ['Base del intervalo', route.baseIntervalo, origenTexto(route.origenPlan)],
            ['Responsable', route.responsable, origenTexto(route.origenPlan)],
            ['Recursos y HH', route.recursos, origenTexto(route.origenPlan)],
            ['Criterio de aceptación', route.aceptacion, origenTexto(route.origenPlan)],
            ['Control / escalamiento', route.escalamiento, origenTexto(route.origenPlan)],
            ['OT', route.ot ? `${route.ot} · ${route.otNota}` : route.otNota, 'Programa!K'],
            ['Justificación / riesgo', route.justificacion, origenTexto(route.origen)],
            ['Dato pendiente y validación', route.datoPendiente, origenTexto(route.origen)],
          ]}
          rowKey={(r) => r[0]}
          file={`ruta_rcm_${route.id}.csv`}
          caption="Trazabilidad del ID"
          cols={[
            { key: 'k', label: 'Campo', minWidth: 170, render: (r) => r[0] },
            { key: 'v', label: 'Contenido', minWidth: 360, render: (r) => r[1] },
            { key: 'o', label: 'Origen Excel', nowrap: true, render: (r) => <code>{r[2]}</code>, csv: (r) => r[2] },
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

      <Card title="Datos pendientes y validación" scope="Supuestos por comprobar declarados en Decision_RCM · no provienen de mediciones">
        <DataTable
          rows={PENDIENTES}
          rowKey={(s) => s.id}
          file="datos_pendientes_rcm.csv"
          caption="Datos pendientes"
          cols={[
            { key: 'i', label: 'ID', nowrap: true, render: (s) => s.id },
            { key: 'p', label: 'Dato pendiente y forma de validarlo', minWidth: 360, render: (s) => s.pendiente },
            { key: 'e', label: 'Estado de validación', minWidth: 200, render: (s) => <Badge variant="pendiente">{s.estado}</Badge>, csv: (s) => s.estado },
            { key: 'o', label: 'Origen Excel', nowrap: true, render: (s) => <code>{origenTexto(s.origen)}</code>, csv: (s) => origenTexto(s.origen) },
          ]}
        />
      </Card>
    </div>
  );
}

function Row({ sev, ctx }: { sev: number; ctx: Ctx }) {
  return (
    <div role="row" style={{ display: 'contents' }}>
      <div className="axis" role="rowheader">
        S{sev}
      </div>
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
    </div>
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
