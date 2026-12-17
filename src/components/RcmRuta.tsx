import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Badge, Note } from './ui';
import { CRITERIO_GENERAL, DIAGRAMA_FUENTE, ENTRADAS, RAMAS, evidenciaPorPaso, type Conformidad, type RamaId } from '../core/rcm';

const RAMA_ORDEN: RamaId[] = ['H', 'S/E', 'O', 'N'];

/** Ruta RCM II como diagrama de pasos: preguntas de entrada, rama, preguntas Sí/No con evidencia y salida. */
export function RcmRuta({ id, c, factibilidad, justificacion, fallaMultiple, estado }: { id: string; c: Conformidad; factibilidad: string; justificacion: string; fallaMultiple: string; estado: string }) {
  const rec = c.recorrido;
  const ev = evidenciaPorPaso(factibilidad);
  const rama = rec.rama ? RAMAS[rec.rama] : null;
  const alt = c.alternativa;
  const idxAlt = alt ? rec.pasos.length - 1 : -1;
  return (
    <div>
      {c.problemas.length ? (
        <Note tone="crit">
          <strong>
            <TriangleAlert size={14} aria-hidden="true" /> Respuestas del Excel que no calzan con el diagrama.
          </strong>{' '}
          Se informan sin corregir:
          <ul className="plain">
            {c.problemas.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Note>
      ) : (
        <p className="small" style={{ margin: '0 0 8px' }}>
          <Badge tone="ok" icon={CircleCheck}>
            Ruta válida en el diagrama
          </Badge>{' '}
          <span className="muted">Rama, códigos y salida fijados por {DIAGRAMA_FUENTE.split('/').pop()} con las respuestas Sí/No de Decision_RCM.</span>
        </p>
      )}
      <div className="rcm-ramas" role="list" aria-label="Ramas del diagrama">
        {RAMA_ORDEN.map((r) => (
          <span key={r} role="listitem" className={`rcm-rama ${rec.rama === r ? 'on' : ''}`} aria-current={rec.rama === r ? 'step' : undefined}>
            {RAMAS[r].titulo}
          </span>
        ))}
      </div>
      <ol className="flow" aria-label={`Ruta RCM ${id}`}>
        {rec.entrada.map((e) => {
          const sig = e.id === 'H' ? (e.respuesta === 'No' ? 'Rama H · Falla oculta' : 'Pasa a S') : e.id === 'S' ? (e.respuesta === 'Sí' ? 'Rama S/E' : 'Pasa a E') : e.id === 'E' ? (e.respuesta === 'Sí' ? 'Rama S/E' : 'Pasa a O') : e.respuesta === 'Sí' ? 'Rama O' : 'Rama N';
          return (
            <li key={e.id} className="flow-node node-entrada">
              <div className="flow-k">{ENTRADAS[e.id].titulo}</div>
              <div className="small">{ENTRADAS[e.id].pregunta}</div>
              <div className="flow-answer">
                <Badge tone={e.respuesta === 'Sí' ? 'ctx' : 'neutral'}>{e.respuesta}</Badge>
                {e.provisional && <Badge variant="supuesto">Provisional</Badge>}
                <span className="small muted">→ {sig}</span>
              </div>
            </li>
          );
        })}
        {rama && (
          <li className="flow-node node-rama">
            <div className="flow-k">Consecuencia</div>
            <div>
              <strong>{rama.titulo}</strong>
            </div>
            <div className="small muted">¿Falla múltiple? {fallaMultiple}</div>
          </li>
        )}
        {rec.pasos.map((p, i) => (
          <li key={p.code} className="flow-node node-decision">
            <div className="flow-k">{p.code}</div>
            <div className="small">{p.pregunta}</div>
            <div className="flow-answer">
              <Badge tone={p.respuesta === 'Sí' ? 'ctx' : 'neutral'}>{p.respuesta}</Badge>
              {p.provisional && <Badge variant="supuesto">Provisional</Badge>}
              <span className="small muted">→ {p.sigue}</span>
            </div>
            {ev.porCodigo[p.code] && <div className="small">Evidencia: {ev.porCodigo[p.code]}</div>}
            {i === idxAlt && alt && (
              <div className="flow-alt small">
                <strong>Si {p.code} resulta No:</strong>{' '}
                {alt.pasos.slice(i + 1).map((q) => `${q.code} ${q.respuesta} (${q.pregunta.replace(/^¿|\?$/g, '').toLowerCase()})`).join(' → ')} → <strong>{alt.salida}</strong>
                {alt.criterios.filter((x) => !rec.criterios.includes(x)).map((x) => (
                  <div key={x}>Criterio: {x}</div>
                ))}
              </div>
            )}
          </li>
        ))}
        <li className={`flow-node flow-out ${rec.provisional || /provisional|pendiente/i.test(estado) ? 'is-prov' : ''}`}>
          <div className="flow-k">Salida</div>
          <div>
            <strong>{rec.salida ?? 'Sin salida: ruta incompleta'}</strong>
            {rec.salida && rama && rec.salida === rama.final && rama.finalTexto !== rama.final ? <span className="small"> · {rama.finalTexto.replace(rama.final + '. ', '')}</span> : null}
          </div>
          {rec.criterios.length > 0 && (
            <ul className="plain small">
              {rec.criterios.map((x) => (
                <li key={x}>Criterio: {x}</li>
              ))}
            </ul>
          )}
          <div className="small">Estado: {estado}</div>
        </li>
      </ol>
      {(ev.general.length > 0 || justificacion) && (
        <p className="small muted" style={{ marginTop: 8 }}>
          {ev.general.length > 0 && <>Evidencia: {ev.general.join(' ')} </>}
          {justificacion && <>Justificación: {justificacion}</>}
        </p>
      )}
      <p className="small muted">Criterio de tarea: {CRITERIO_GENERAL}</p>
    </div>
  );
}
