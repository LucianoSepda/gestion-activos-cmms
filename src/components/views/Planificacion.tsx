import { useMemo, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, Seg } from '../ui';
import { checkSchedule, type ScheduleCheck, type ScheduleEntry, type ScheduleStatus } from '../../core/planning';
import { BACKLOG_NOTES, ESCALATION_NOTE, EXECUTION_STATUS, OT_DETAIL, OT_DETAIL_TITLE, OT_REFERENCIA, PILOT, PROGRAMA_NOTE, RCM_ROUTES, SCHEDULE_DEFAULT, SCHEDULE_ORIGIN, origenTexto } from '../../core/caseDecisions';
import { fmtDate, fmtInt, fmtNum, fmtTime } from '../../core/format';
import type { ScheduleSnapshot } from '../../core/project';
import type { CapacityRow, WorkOrder } from '../../core/attachments';

const DAYS = ['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08', '2026-01-09'];
const DAY_LABEL = ['Lun 05/01', 'Mar 06/01', 'Mié 07/01', 'Jue 08/01', 'Vie 09/01'];
const ESPS = ['Mecánica', 'Eléctrica', 'Instrumentación'];
const v = (p: { status: string; value?: number }) => (p.status === 'ok' ? (p.value as number) : null);

export function summarize(s: ScheduleCheck): string {
  const conf = s.conflicts.map((c) => `${fmtDate(c.fecha)} ${c.especialidad} ${fmtTime(c.desde)}–${fmtTime(c.hasta)}: ${c.tecnicos} técnicos > ${c.max ?? '—'} (${c.ots.join(', ')})`);
  const hh = s.daily.filter((d) => !d.ok).map((d) => `${fmtDate(d.fecha)} ${d.especialidad}: ${fmtNum(d.hh, 1)} HH > ${fmtNum(d.capacidad, 1)}`);
  const bad = s.entries.filter((e) => !e.ok).map((e) => `${e.ot}: ${e.checks.filter((c) => c.state === 'No cumple').map((c) => c.name).join(', ')}`);
  return [
    `Programadas ${s.programmed} · ${fmtNum(s.hhTotal, 1)} HH · diferidas ${s.deferred} · retenidas ${s.retained} · ${s.feasible ? 'Factible' : 'No factible'}`,
    conf.length ? `Dotación: ${conf.join('; ')}` : 'Dotación: sin conflictos',
    hh.length ? `HH diarias: ${hh.join('; ')}` : 'HH diarias: dentro de capacidad',
    ...(bad.length ? [`Comprobaciones: ${bad.join('; ')}`] : []),
  ].join('\n');
}

export function Planificacion({ ctx }: { ctx: Ctx }) {
  const { engine, project } = ctx;
  const [mode, setMode] = useState<'calendario' | 'tabla'>('calendario');
  const orders = engine.orders;
  const capacity = engine.capacity;
  const check = useMemo(() => (orders && capacity ? checkSchedule(orders, capacity, project.schedule) : null), [orders, capacity, project.schedule]);

  if (!orders) return <Note tone="pend">Falta la cartera de OT (CSV 04): backlog y programa no son estimables.</Note>;

  const setEntry = (ot: string, patch: Partial<ScheduleEntry>) =>
    ctx.update((p) => ({ ...p, schedule: p.schedule.map((e) => (e.ot === ot ? { ...e, ...patch } : e)) }));
  const snapshot = (label: string, schedule: ScheduleEntry[]) => {
    if (!capacity) return;
    const s = checkSchedule(orders, capacity, schedule);
    const snap: ScheduleSnapshot = { label, at: new Date().toISOString(), schedule, summary: summarize(s) };
    ctx.update((p) => ({ ...p, schedule, snapshots: [...p.snapshots, snap] }));
  };
  const simulate = () => {
    const sched = project.schedule.map((e) => (e.ot === 'TF-02' ? { ...e, status: 'Programada' as ScheduleStatus, fecha: '2026-01-05', inicio: '08:00', fin: '12:00' } : e.ot === 'TF-01' ? { ...SCHEDULE_DEFAULT[0] } : e));
    snapshot('Antes · TF-01 y TF-02 superpuestas (simulación)', sched);
    ctx.notify('Simulación aplicada: TF-02 programada en la misma ventana que TF-01. Revise el conflicto.', 'sim');
  };
  const correct = () => {
    const def = SCHEDULE_DEFAULT.find((e) => e.ot === 'TF-02')!;
    const sched = project.schedule.map((e) => (e.ot === 'TF-02' ? { ...def } : e));
    snapshot('Después · TF-02 diferida (corrección)', sched);
    ctx.notify('Programa corregido: TF-02 vuelve a diferida. Se registró la evidencia.', 'ok');
  };
  const defer = (ot: string) => setEntry(ot, { status: 'Diferida', fecha: '', inicio: '', fin: '', motivo: 'Conflicto de dotación o capacidad en la ventana asignada.', accion: 'Solicitar nueva ventana antes del plazo.' });

  return (
    <div className="stack">
      <Note tone="crit">
        <strong>Escalamiento vigente.</strong> {ESCALATION_NOTE} <span className="small">(Criticidad_FMECA, decisión del equipo)</span>
      </Note>

      <Card title="Backlog por especialidad" scope="Cartera 04 (10 OT) y capacidad neta de la semana 05–09/01/2026 (CSV 05) · misma especialidad, sin compensaciones">
        <DataTable
          rows={engine.backlog}
          rowKey={(b) => b.especialidad}
          file="backlog.csv"
          caption="Backlog"
          cols={[
            { key: 'e', label: 'Especialidad', nowrap: true, render: (b) => b.especialidad },
            { key: 'c', label: 'Capacidad semanal HH', num: true, render: (b) => (b.capacidadSemana === null ? 'Sin dato' : fmtNum(b.capacidadSemana, 1)), csv: (b) => b.capacidadSemana },
            { key: 'p', label: 'HH pendientes', num: true, render: (b) => fmtNum(b.hhPendientes, 1), csv: (b) => b.hhPendientes },
            { key: 'l', label: 'HH listas', num: true, render: (b) => fmtNum(b.hhListas, 1), csv: (b) => b.hhListas },
            { key: 'bt', label: 'Backlog total (sem.)', num: true, render: (b) => (b.backlogTotal === null ? b.reason : fmtNum(b.backlogTotal, 3)), csv: (b) => b.backlogTotal },
            { key: 'bl', label: 'Backlog listo (sem.)', num: true, render: (b) => (b.backlogListo === null ? b.reason : fmtNum(b.backlogListo, 3)), csv: (b) => b.backlogListo },
          ]}
        />
        <p className="muted small" style={{ marginTop: 8 }}>
          Backlog = HH pendientes (o listas) / capacidad neta semanal de la misma especialidad. Lista = materiales, permisos y alcance preparados. Estos totales no prueban que cualquier combinación diaria sea factible.
        </p>
        <ul className="plain small">
          {BACKLOG_NOTES.map((n) => (
            <li key={n.fila}>
              <strong>{n.especialidad}:</strong> {n.texto} <span className="muted">({origenTexto(n)})</span>
            </li>
          ))}
        </ul>
      </Card>

      {!capacity ? (
        <Note tone="pend">Falta la capacidad (CSV 05): el programa no puede comprobarse.</Note>
      ) : (
        <Card
          title="Programa semanal 05–09/01/2026"
          scope="Programa simulado propuesto por el grupo (hoja Programa) · editable · las comprobaciones se recalculan en cada cambio"
          actions={
            <>
              <Badge variant="simulacion">Programa simulado</Badge>
              <Badge variant="sin-ejecucion" />
              <Seg label="Vista del programa" value={mode} onChange={setMode} options={[{ id: 'calendario', label: 'Calendario' }, { id: 'tabla', label: 'Tabla' }]} />
            </>
          }
        >
          {check && (
            <div className="row" style={{ marginBottom: 12 }}>
              <Badge tone={check.feasible ? 'ok' : 'crit'}>{check.feasible ? 'Factible' : 'No factible'}</Badge>
              <span className="tab">
                {check.programmed} programadas · {fmtNum(check.hhTotal, 1)} HH · {check.deferred} diferidas · {check.retained} retenidas
              </span>
            </div>
          )}
          {mode === 'calendario' && check && <Calendar orders={orders} schedule={project.schedule} check={check} />}
          {check && <CapacityBars capacity={capacity} check={check} />}
          {mode === 'tabla' && check && <ScheduleTable ctx={ctx} orders={orders} check={check} setEntry={setEntry} />}
          {mode === 'calendario' && <p className="muted small">El calendario es una lectura; edite estado, fecha y horario en «Tabla».</p>}

          {check && check.conflicts.length > 0 && (
            <Note tone="crit">
              <strong>Conflicto de dotación simultánea.</strong>
              <ul className="plain">
                {check.conflicts.map((c, i) => (
                  <li key={i}>
                    {fmtDate(c.fecha)} · {c.especialidad} · {fmtTime(c.desde)}–{fmtTime(c.hasta)}: {c.tecnicos} técnicos activos &gt; máximo {c.max ?? 'sin dato'}. Causan el conflicto: {c.ots.join(', ')}.{' '}
                    {c.ots.slice(1).map((ot) => (
                      <button key={ot} className="btn link" type="button" onClick={() => defer(ot)}>
                        Diferir {ot}
                      </button>
                    ))}
                  </li>
                ))}
              </ul>
            </Note>
          )}
          {check && (
            <>
              <h3 style={{ margin: '16px 0 8px' }}>HH diarias por especialidad</h3>
              <DataTable
                rows={check.daily}
                rowKey={(d) => `${d.fecha}-${d.especialidad}`}
                file="hh_diarias.csv"
                caption="HH diarias"
                empty="Sin OT programadas."
                cols={[
                  { key: 'f', label: 'Fecha', nowrap: true, render: (d) => fmtDate(d.fecha) },
                  { key: 'e', label: 'Especialidad', nowrap: true, render: (d) => d.especialidad },
                  { key: 'o', label: 'OT', nowrap: true, render: (d) => d.ots.join(', ') },
                  { key: 'h', label: 'HH programadas', num: true, render: (d) => fmtNum(d.hh, 1), csv: (d) => d.hh },
                  { key: 'c', label: 'Capacidad neta HH', num: true, render: (d) => fmtNum(d.capacidad, 1), csv: (d) => d.capacidad },
                  { key: 's', label: 'Resultado', nowrap: true, render: (d) => <Badge variant={d.ok ? 'cumple' : 'no-cumple'}>{d.ok ? 'Cumple' : 'Excede'}</Badge>, csv: (d) => (d.ok ? 'Cumple' : 'Excede') },
                ]}
              />
              <p className="muted small">La dotación concurrente se comprueba aparte con los intervalos de inicio y fin; no basta con dividir las HH del día por las horas del turno.</p>
            </>
          )}

          <h3 style={{ margin: '16px 0 8px' }}>Prueba de superposición y evidencia</h3>
          <Note tone="sim">
            Programe TF-01 y TF-02 en la misma ventana del lunes (ambas mecánica, 2 técnicos, 08:00–12:00) y compruebe el exceso. Luego corrija y repita. Cada paso registra el estado del programa.
          </Note>
          <div className="row" style={{ margin: '8px 0' }}>
            <button className="btn" type="button" onClick={simulate}>
              Superponer TF-01 y TF-02
            </button>
            <button className="btn" type="button" onClick={correct}>
              Corregir y registrar
            </button>
            <button className="btn" type="button" onClick={() => ctx.update((p) => ({ ...p, schedule: SCHEDULE_DEFAULT.map((e) => ({ ...e })) }))}>
              Restaurar programa propuesto
            </button>
          </div>
          {project.snapshots.length > 0 && (
            <DataTable
              rows={project.snapshots}
              rowKey={(s, i) => `${s.at}-${i}`}
              file="evidencia_programa.csv"
              caption="Evidencia del programa"
              cols={[
                { key: 'l', label: 'Estado', nowrap: true, render: (s) => s.label },
                { key: 'a', label: 'Registrado', nowrap: true, render: (s) => new Date(s.at).toLocaleString('es-CL') },
                { key: 's', label: 'Resultado', minWidth: 260, render: (s) => <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 'var(--fs-sm)' }}>{s.summary}</pre>, csv: (s) => s.summary },
              ]}
            />
          )}
        </Card>
      )}

      <Card title={OT_DETAIL_TITLE.titulo} scope={`${PILOT.equipo} · ${OT_DETAIL_TITLE.subtitulo}`} actions={<Badge variant="decision">Decisión validada del Excel · OT_Detalle</Badge>}>
        <TfCard order={orders.find((o) => o.ot === PILOT.ot)} />
      </Card>

      <Card title="Seguimiento de ejecución" scope="Registro futuro de las OT programadas">
        <Note tone="pend">
          <strong>{EXECUTION_STATUS}.</strong> El programa es una propuesta simulada; no se generan registros de ejecución ni aceptación a partir de él.
        </Note>
        <DataTable
          rows={project.schedule.filter((e) => e.status === 'Programada')}
          rowKey={(e) => e.ot}
          caption="Ejecución futura"
          cols={[
            { key: 'o', label: 'OT', nowrap: true, render: (e) => e.ot },
            { key: 'f', label: 'Fecha prevista', nowrap: true, render: (e) => e.fecha.split('-').reverse().join('/') },
            { key: 't', label: 'Terminada', render: () => 'Sin registro' },
            { key: 'a', label: 'Aceptación aprobada', render: () => 'Sin registro' },
          ]}
        />
      </Card>
    </div>
  );
}

function ScheduleTable({ ctx, orders, check, setEntry }: { ctx: Ctx; orders: WorkOrder[]; check: ScheduleCheck; setEntry: (ot: string, p: Partial<ScheduleEntry>) => void }) {
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">Programa editable</caption>
        <thead>
          <tr>
            <th>OT</th>
            <th>Equipo · especialidad</th>
            <th className="num">Téc. × h = HH</th>
            <th>Lista</th>
            <th>Ventana · plazo</th>
            <th>Estado</th>
            <th>Fecha y horario</th>
            <th>Motivo y acción pendiente</th>
            <th>Comprobación</th>
          </tr>
        </thead>
        <tbody>
          {ctx.project.schedule.map((e) => {
            const o = orders.find((x) => x.ot === e.ot);
            const c = check.entries.find((x) => x.ot === e.ot);
            if (!o) return null;
            const fails = c?.checks.filter((k) => k.state === 'No cumple') ?? [];
            return (
              <tr key={e.ot}>
                <td>
                  <strong>{e.ot}</strong>
                </td>
                <td>
                  {o.equipo}
                  <div className="muted small">
                    {o.especialidad} · {o.alcance}
                  </div>
                </td>
                <td className="num">
                  {v(o.tecnicos)} × {v(o.duracion)} = {v(o.hh)}
                </td>
                <td>{o.listo ? <Badge tone="ok">Lista</Badge> : <Badge tone="pend">No lista</Badge>}</td>
                <td className="small">
                  {fmtDate(v(o.fechaVentana))} {fmtTime(v(o.desde))}–{fmtTime(v(o.hasta))}
                  <div className="muted">Plazo {fmtDate(v(o.fechaLimite))}</div>
                </td>
                <td>
                  <select aria-label={`Estado de ${e.ot}`} value={e.status} onChange={(ev) => setEntry(e.ot, { status: ev.target.value as ScheduleStatus })}>
                    <option>Programada</option>
                    <option>Diferida</option>
                    <option>Retenida</option>
                  </select>
                </td>
                <td>
                  {e.status === 'Programada' ? (
                    <div className="row">
                      <select aria-label={`Fecha de ${e.ot}`} value={e.fecha} onChange={(ev) => setEntry(e.ot, { fecha: ev.target.value })}>
                        <option value="">—</option>
                        {DAYS.map((d, i) => (
                          <option key={d} value={d}>
                            {DAY_LABEL[i]}
                          </option>
                        ))}
                      </select>
                      <input aria-label={`Inicio de ${e.ot}`} type="time" step={1800} value={e.inicio} onChange={(ev) => setEntry(e.ot, { inicio: ev.target.value })} />
                      <input aria-label={`Fin de ${e.ot}`} type="time" step={1800} value={e.fin} onChange={(ev) => setEntry(e.ot, { fin: ev.target.value })} />
                    </div>
                  ) : (
                    <span className="muted">No programada</span>
                  )}
                </td>
                <td style={{ minWidth: 220 }}>
                  <input aria-label={`Motivo de ${e.ot}`} type="text" style={{ width: '100%' }} value={e.motivo} placeholder="Motivo" onChange={(ev) => setEntry(e.ot, { motivo: ev.target.value })} />
                  {SCHEDULE_ORIGIN[e.ot] && (
                    <div className="muted small">
                      Excel: Programa!J{SCHEDULE_ORIGIN[e.ot].fila}
                      {SCHEDULE_ORIGIN[e.ot].idFmeca ? ` · ID ${SCHEDULE_ORIGIN[e.ot].idFmeca}` : ''}
                    </div>
                  )}
                  {e.status !== 'Programada' && (
                    <input aria-label={`Acción pendiente de ${e.ot}`} type="text" style={{ width: '100%', marginTop: 4 }} value={e.accion} placeholder="Acción para levantar la restricción" onChange={(ev) => setEntry(e.ot, { accion: ev.target.value })} />
                  )}
                </td>
                <td className="small">
                  {c?.ok ? <Badge variant="cumple" /> : <Badge variant="no-cumple" />}
                  {fails.map((f) => (
                    <div key={f.name}>
                      {f.name}: {f.detail}
                    </div>
                  ))}
                  {e.status === 'Programada' && c && (
                    <details>
                      <summary className="small">Detalle</summary>
                      {c.checks.map((k) => (
                        <div key={k.name}>
                          {k.state === 'Cumple' ? '✓' : '✗'} {k.name}: {k.detail}
                        </div>
                      ))}
                    </details>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Calendar({ orders, schedule, check }: { orders: WorkOrder[]; schedule: ScheduleEntry[]; check: ScheduleCheck }) {
  const START = 8 * 60;
  const SPAN = 8 * 60;
  const conflictOts = new Set(check.conflicts.flatMap((c) => c.ots));
  const overDay = new Set(check.daily.filter((d) => !d.ok).flatMap((d) => d.ots));
  return (
    <div style={{ overflowX: 'auto' }}>
      <div className="cal" role="table" aria-label="Calendario del programa: filas especialidad, columnas días, 08:00 a 16:00">
        <div role="row" style={{ display: 'contents' }}>
          <div className="h" role="columnheader" aria-label="Especialidad" />
          {DAY_LABEL.map((d) => (
            <div key={d} className="h" role="columnheader">
              {d}
            </div>
          ))}
        </div>
        {ESPS.map((esp) => (
          <Lane key={esp} esp={esp} />
        ))}
      </div>
      <p className="muted small">Cada carril cubre el turno 08:00–16:00. Fondo rosa: OT que generan un conflicto de dotación o exceden HH diarias.</p>
    </div>
  );
  function Lane({ esp }: { esp: string }) {
    return (
      <div role="row" style={{ display: 'contents' }}>
        <div className="h" role="rowheader">
          {esp}
        </div>
        {DAYS.map((d) => {
          const items = schedule.filter((e) => e.status === 'Programada' && e.fecha === d && orders.find((o) => o.ot === e.ot)?.especialidad === esp);
          return (
            <div key={d} className="lane" role="cell" aria-label={`${esp} ${d}: ${items.map((i) => `${i.ot} ${i.inicio}-${i.fin}`).join(', ') || 'sin OT'}`}>
              {items.map((e, idx) => {
                const [ah, am] = e.inicio.split(':').map(Number);
                const [bh, bm] = e.fin.split(':').map(Number);
                const a = ah * 60 + am;
                const b = bh * 60 + bm;
                const top = Math.max(0, ((a - START) / SPAN) * 100);
                const h = Math.max(8, ((b - a) / SPAN) * 100);
                const o = orders.find((x) => x.ot === e.ot)!;
                const bad = conflictOts.has(e.ot) || overDay.has(e.ot);
                return (
                  <div key={e.ot} className={`blk ${bad ? 'conflict' : ''}`} style={{ top: `${top}%`, height: `${h}%`, left: `calc(${(idx * 100) / items.length}% + 2px)`, right: 'auto', width: `calc(${100 / items.length}% - 4px)` }}>
                    {bad && <TriangleAlert size={12} aria-hidden="true" className="blk-warn" />}
                    <strong>{e.ot}</strong> {e.inicio}–{e.fin} · {v(o.tecnicos)} téc.{bad ? ' · conflicto' : ''}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  }
}

function TfCard({ order }: { order?: WorkOrder }) {
  const link = RCM_ROUTES.find((r) => r.ot === PILOT.ot);
  return (
    <div className="grid two">
      <div>
        <dl className="fact">
          <dt>Cartera</dt>
          <dd>
            <Badge variant="fuente" /> {order ? `${order.alcance} · ${order.especialidad} · prioridad ${order.prioridad}` : 'Sin dato'}
          </dd>
          <dt>Preparación</dt>
          <dd>
            {order ? `Materiales ${order.materiales} · permisos ${order.permisos} · alcance ${order.alcanceListo}` : '—'} {order && !order.listo && <Badge variant="pendiente">No lista</Badge>}
          </dd>
          <dt>HH</dt>
          <dd className="tab">{order ? `${v(order.tecnicos)} técnico(s) × ${v(order.duracion)} h = ${fmtInt(v(order.hh))} HH` : '—'}</dd>
          <dt>Ventana</dt>
          <dd>{order ? `${fmtDate(v(order.fechaVentana))} ${fmtTime(v(order.desde))}–${fmtTime(v(order.hasta))} · plazo ${fmtDate(v(order.fechaLimite))}` : '—'}</dd>
          {link && (
            <>
              <dt>Vínculo RCM</dt>
              <dd>
                {link.id} · {link.politica}
              </dd>
            </>
          )}
        </dl>
      </div>
      <div>
        <h4 style={{ marginBottom: 4 }}>Referencia de la OT ({origenTexto(OT_REFERENCIA)})</h4>
        <dl className="fact small">
          <dt>Competencia</dt>
          <dd>{OT_REFERENCIA.competencia}</dd>
          <dt>Recursos</dt>
          <dd>{OT_REFERENCIA.recursos}</dd>
          <dt>Autorizaciones</dt>
          <dd>{OT_REFERENCIA.autorizaciones}</dd>
          <dt>Ejecución</dt>
          <dd>{OT_REFERENCIA.ejecucion}</dd>
          <dt>Aceptación</dt>
          <dd>{OT_REFERENCIA.aceptacion}</dd>
        </dl>
      </div>
      <div style={{ gridColumn: '1 / -1' }}>
        <DataTable
          rows={OT_DETAIL}
          rowKey={(r) => r.campo}
          file={`ot_${PILOT.ot}.csv`}
          caption={`Detalle de ${PILOT.ot}`}
          cols={[
            { key: 'c', label: 'Campo', minWidth: 170, render: (r) => r.campo },
            { key: 'd', label: 'Definición', minWidth: 320, render: (r) => r.desarrollo },
            { key: 'f', label: 'Fuente o registro', minWidth: 240, render: (r) => r.fuente },
            { key: 'o', label: 'Origen Excel', nowrap: true, render: (r) => <code>{origenTexto(r.origen)}</code>, csv: (r) => origenTexto(r.origen) },
          ]}
        />
        <p className="muted small">{PROGRAMA_NOTE.texto}</p>
      </div>
    </div>
  );
}

/** Uso de capacidad: HH programadas / HH netas por día y especialidad. */
function CapacityBars({ capacity, check }: { capacity: CapacityRow[]; check: ScheduleCheck }) {
  return (
    <div style={{ overflowX: 'auto', margin: 'var(--space-3) 0' }}>
      <h3 style={{ margin: '0 0 var(--space-2)' }}>Uso de capacidad diaria (HH programadas / HH netas)</h3>
      <div className="capgrid" role="table" aria-label="Uso de capacidad por día y especialidad">
        <div role="row" style={{ display: 'contents' }}>
          <div className="h" role="columnheader" aria-label="Especialidad" />
          {DAY_LABEL.map((d) => (
            <div key={d} className="h" role="columnheader">
              {d}
            </div>
          ))}
        </div>
        {ESPS.map((esp) => (
          <CapRow key={esp} esp={esp} capacity={capacity} check={check} />
        ))}
      </div>
    </div>
  );
}

function CapRow({ esp, capacity, check }: { esp: string; capacity: CapacityRow[]; check: ScheduleCheck }) {
  return (
    <div role="row" style={{ display: 'contents' }}>
      <div className="h" role="rowheader">
        {esp}
      </div>
      {DAYS.map((d) => {
        const ms = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
        const cap = capacity.find((c) => c.especialidad === esp && v(c.fecha) === ms);
        const net = cap ? v(cap.hh) : null;
        const hh = check.daily.find((x) => x.especialidad === esp && x.fecha === ms)?.hh ?? 0;
        const over = net !== null && hh > net;
        const pct = net ? Math.min(hh / net, 1) * 100 : 0;
        return (
          <div key={d} className={`capcell ${over ? 'over' : ''}`} role="cell" aria-label={`${esp} ${d}: ${fmtNum(hh, 1)} de ${net === null ? 'sin dato' : fmtNum(net, 1)} HH${over ? ', excede la capacidad' : ''}`}>
            <div className="captrack">
              <div className="capbar" style={{ width: `${pct}%` }} />
            </div>
            <span className="tab small">
              {over && <TriangleAlert size={12} aria-hidden="true" />} {fmtNum(hh, 1)} / {net === null ? '—' : fmtNum(net, 1)} HH{over ? ' · excede' : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}
