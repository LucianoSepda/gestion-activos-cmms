import { useMemo, useState } from 'react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, Seg } from '../ui';
import { SOURCES, missingImpact } from '../../core/sources';
import { computeEngine, loteEffects, type Sources } from '../../core/engine';
import { fmtClp, fmtInt, fmtNum } from '../../core/format';
import type { Exclusion, HistRecord, Observation } from '../../core/history';

type QRow = { kind: 'Exclusión' | 'Observación'; e: Exclusion | Observation };

export function Datos({ ctx }: { ctx: Ctx }) {
  const { engine, project } = ctx;
  const q = engine.quality;
  const [qf, setQf] = useState<'todas' | 'exclusiones' | 'observaciones'>('todas');
  const impact = missingImpact(engine.present);

  const qrows: QRow[] = useMemo(() => {
    if (!q) return [];
    const ex = q.exclusions.map((e) => ({ kind: 'Exclusión' as const, e }));
    const ob = q.observations.map((e) => ({ kind: 'Observación' as const, e }));
    return qf === 'exclusiones' ? ex : qf === 'observaciones' ? ob : [...ex, ...ob];
  }, [q, qf]);

  const srcMap: Sources = useMemo(() => Object.fromEntries(project.sources.map((s) => [s.id, s])), [project.sources]);
  const lotePreview = useMemo(() => (engine.present.has('07') && engine.present.has('00') ? { base: computeEngine(srcMap, false), lote: computeEngine(srcMap, true) } : null), [srcMap, engine.present]);

  return (
    <div className="stack">
      <Card title="Fuentes del caso" scope={`Inventario de archivos accesibles · ${ctx.dataLabel}`}>
        {project.sources.some((s) => s.kind === 'vista_previa') && (
          <Note tone="pend">
            <strong>Vista previa con datos del Excel.</strong> Las copias provienen de las hojas fuente del libro de referencia (sin títulos, totales ni columnas calculadas). No son los CSV originales de Adjuntos_CMMS; la
            comprobación con los originales queda pendiente.
          </Note>
        )}
        <DataTable
          rows={engine.statuses}
          rowKey={(s) => s.id}
          file="inventario_fuentes.csv"
          caption="Inventario de fuentes"
          cols={[
            { key: 'f', label: 'Archivo', nowrap: true, render: (s) => s.file },
            {
              key: 'st',
              label: 'Estado',
              render: (s) =>
                !s.present ? <Badge tone="crit">Ausente</Badge> : s.missingFields.length ? <Badge tone="crit">Campos faltantes</Badge> : s.rows === s.expectedRows ? <Badge tone="ok">Leído</Badge> : <Badge tone="pend">Filas distintas</Badge>,
              csv: (s) => (!s.present ? 'Ausente' : s.missingFields.length ? 'Campos faltantes' : s.rows === s.expectedRows ? 'Leído' : 'Filas distintas'),
            },
            { key: 'k', label: 'Origen', nowrap: true, render: (s) => (s.kind === 'vista_previa' ? 'Vista previa Excel' : s.kind === 'usuario' ? 'Cargado por el usuario' : s.kind === 'original' ? 'CSV original' : '—') },
            { key: 'r', label: 'Filas', num: true, render: (s) => (s.rows === null ? '—' : fmtInt(s.rows)) },
            { key: 'e', label: 'Referencia', num: true, render: (s) => fmtInt(s.expectedRows) },
            { key: 'b', label: 'BOM', render: (s) => (s.present ? (s.hadBom ? 'Sí' : 'No') : '—') },
            { key: 'm', label: 'Observaciones', minWidth: 220, render: (s) => [...s.missingFields.map((m) => `Falta «${m}»`), ...s.parseErrors.slice(0, 3)].join(' · ') || '—' },
            { key: 'u', label: 'Se usa para', minWidth: 240, render: (s) => SOURCES.find((d) => d.id === s.id)!.usedFor.join(', ') },
          ]}
        />
        {impact.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <Note tone="pend">
              <strong>Fuentes ausentes y cálculos afectados.</strong>
              <ul className="plain">
                {impact.map((i) => (
                  <li key={i.id}>
                    {i.file}: {i.affects.join(', ')} → No estimable. Las demás vistas siguen operativas.
                  </li>
                ))}
              </ul>
            </Note>
          </div>
        )}
      </Card>

      {q && (
        <Card title="Calidad del historial" scope={`P01 · ${engine.loteApplied ? 'Base + lote 07' : 'Base'} · reglas sobre los 25 campos de negocio`}>
          <Funnel q={q} loteRows={engine.loteApplied ? engine.loteRecords.length : 0} />
          <Note>
            Reglas: se quita solo el apóstrofe inicial y se normalizan espacios en una copia tipificada; OT, Aviso y Equipo se mantienen como texto; fechas DD-MM-AAAA HH:mm sin zona horaria; vacío ≠ cero. Duplicado exacto = mismos
            25 campos normalizados, sin archivo ni fila. Fin anterior al inicio se excluye y se conserva con su motivo; fechas iguales y registros sin fin se mantienen. Detención mayor que duración se marca y el cálculo
            principal usa las horas registradas.
          </Note>
          <div className="row" style={{ marginTop: 12 }}>
            <Seg label="Tipo de registro" value={qf} onChange={setQf} options={[{ id: 'todas', label: 'Todas' }, { id: 'exclusiones', label: 'Exclusiones' }, { id: 'observaciones', label: 'Observaciones' }]} />
          </div>
          <DataTable
            tall
            limit={150}
            rows={qrows}
            rowKey={(r, i) => `${r.e.rec.id}-${i}`}
            file="exclusiones_y_observaciones.csv"
            caption="Exclusiones y observaciones"
            expandLabel="Ver registro original"
            expand={(r) => <RawRecord rec={r.e.rec} />}
            cols={[
              { key: 'k', label: 'Tipo', nowrap: true, render: (r) => (r.kind === 'Exclusión' ? <Badge tone="crit">Exclusión</Badge> : <Badge tone="pend">Observación</Badge>), csv: (r) => r.kind },
              { key: 'm', label: 'Motivo', minWidth: 200, render: (r) => ('reason' in r.e ? r.e.reason : r.e.type) },
              { key: 'f', label: 'Archivo', nowrap: true, render: (r) => r.e.rec.file },
              { key: 'r', label: 'Fila', num: true, render: (r) => r.e.rec.row },
              { key: 'ot', label: 'OT', nowrap: true, render: (r) => r.e.rec.ot },
              { key: 'av', label: 'Aviso', nowrap: true, render: (r) => r.e.rec.aviso || '—' },
              { key: 'd', label: 'Detalle', minWidth: 280, render: (r) => r.e.detail },
              { key: 'a', label: 'Cálculo afectado', minWidth: 220, render: (r) => r.e.affects },
            ]}
          />
        </Card>
      )}

      {lotePreview && (
        <Card
          title="Lote de prueba 07"
          scope="Se agrega a una copia del historial · no modifica parte de operación, fallas confirmadas ni cartera"
          actions={<Badge tone={ctx.loteApplied ? 'sim' : 'neutral'}>{ctx.loteApplied ? 'Estado: Base + lote' : 'Estado: Base'}</Badge>}
        >
          <p className="muted small">Predicción antes de aplicar: un correctivo cerrado entra a la cohorte (6 h, 1.200.000 CLP), una preventiva queda fuera, un aviso abierto suma un pendiente y una copia exacta se descarta.</p>
          <DataTable
            rows={loteEffects(lotePreview.lote)}
            rowKey={(r) => r.rec.id}
            file="lote_07_efectos.csv"
            caption="Registros del lote"
            cols={[
              { key: 'r', label: 'Fila', num: true, render: (r) => r.rec.row },
              { key: 'ot', label: 'OT', nowrap: true, render: (r) => r.rec.ot },
              { key: 'av', label: 'Aviso', nowrap: true, render: (r) => r.rec.aviso || '—' },
              { key: 't', label: 'Tipo', nowrap: true, render: (r) => `${r.rec.tipo} · Planif. ${r.rec.planificado}` },
              { key: 'e', label: 'Estado', nowrap: true, render: (r) => r.rec.estado },
              { key: 'h', label: 'Detención h', num: true, render: (r) => (r.rec.downtime.status === 'ok' ? fmtNum(r.rec.downtime.value, 1) : 'Sin dato') },
              { key: 'c', label: 'Costo CLP', num: true, render: (r) => (r.rec.costo.status === 'ok' ? fmtInt(r.rec.costo.value) : 'Sin dato') },
              { key: 'ef', label: 'Efecto', minWidth: 200, render: (r) => <Badge tone={r.effect.startsWith('Ingresa') ? 'ok' : r.effect.startsWith('Pendiente') ? 'pend' : r.effect.startsWith('Descartado') ? 'crit' : 'neutral'}>{r.effect}</Badge>, csv: (r) => r.effect },
              { key: 'd', label: 'Explicación', minWidth: 280, render: (r) => r.detail },
            ]}
          />
          <h3 style={{ margin: '16px 0 8px' }}>Antes y después</h3>
          <DataTable
            rows={loteDiff(lotePreview.base, lotePreview.lote)}
            rowKey={(r) => r.label}
            file="lote_07_antes_despues.csv"
            caption="Comparación base y base + lote"
            cols={[
              { key: 'l', label: 'Control', render: (r) => r.label },
              { key: 'b', label: 'Base', num: true, render: (r) => r.fmt(r.base), csv: (r) => r.base },
              { key: 'a', label: 'Base + lote', num: true, render: (r) => r.fmt(r.lote), csv: (r) => r.lote },
              { key: 'd', label: 'Cambio', num: true, render: (r) => (r.base !== null && r.lote !== null ? r.fmt(r.lote - r.base) : '—'), csv: (r) => (r.base !== null && r.lote !== null ? r.lote - r.base : null) },
            ]}
          />
          <p className="muted small">Los indicadores de los seis pilotos usan CSV 02 y 03; el lote (equipo U-600-P-021, fuera de los pilotos) no los modifica. Reaplicar el mismo lote no vuelve a sumar registros.</p>
        </Card>
      )}

      <Card title="Diccionario de campos" scope="Campos, tipos, claves, relaciones y unidades de las ocho fuentes">
        {SOURCES.map((s) => (
          <details key={s.id} style={{ marginBottom: 8 }}>
            <summary>
              {s.file} · {s.label} · clave: {s.key}
            </summary>
            <p className="muted small">Relaciones: {s.relations}</p>
            <DataTable
              rows={s.fields}
              rowKey={(f) => f.name}
              caption={`Campos de ${s.file}`}
              cols={[
                { key: 'n', label: 'Campo', minWidth: 170, render: (f) => <code>{f.name}</code>, csv: (f) => f.name },
                { key: 't', label: 'Tipo', nowrap: true, render: (f) => typeLabel(f.type) },
                { key: 'u', label: 'Unidad', nowrap: true, render: (f) => f.unit ?? '—' },
                { key: 'o', label: 'Nota', minWidth: 240, render: (f) => f.note ?? '' },
              ]}
            />
          </details>
        ))}
        <p className="muted small">
          <Badge variant="fuente" /> Los nombres con tildes se relacionan con una clave auxiliar sin tildes solo para encontrar el encabezado; el valor visible se conserva.
        </p>
      </Card>
    </div>
  );
}

function typeLabel(t: string) {
  return (
    { id: 'Identificador (texto)', texto: 'Texto', fecha_dma: 'Fecha DD-MM-AAAA HH:mm', fecha_iso: 'Fecha ISO', hora: 'Hora HH:mm', mes: 'Mes AAAA-MM', numero: 'Número (punto decimal)', fraccion: 'Fracción 0–1', si_no: 'Sí / No', entero: 'Entero' } as Record<string, string>
  )[t];
}

function Funnel({ q, loteRows }: { q: NonNullable<Ctx['engine']['quality']>; loteRows: number }) {
  const base = q.received - loteRows;
  const afterDup = q.received - q.duplicates;
  const steps = [
    { label: 'Filas recibidas', v: q.received, sub: loteRows ? `${fmtInt(base)} historial + ${fmtInt(loteRows)} lote 07` : '00_Descarga_CMMS.csv', tone: 'neutral' },
    { label: 'Duplicados exactos', v: -q.duplicates, sub: '25 campos normalizados iguales', tone: 'crit' },
    { label: 'Sin duplicados', v: afterDup, sub: 'Una aparición por registro', tone: 'neutral' },
    { label: 'Fin anterior al inicio', v: -q.inverted, sub: 'Excluidas y conservadas con su motivo', tone: 'crit' },
    { label: 'Base tratada', v: q.treated.length, sub: `${fmtInt(q.observations.length)} observaciones conservadas`, tone: 'ok' },
  ];
  return (
    <figure className="funnel" aria-label={`Embudo de calidad: ${steps.map((s) => `${s.label} ${s.v}`).join(', ')}`}>
      {steps.map((st) => {
        const total = st.v >= 0;
        const w = total ? (st.v / q.received) * 100 : Math.max((Math.abs(st.v) / q.received) * 100, 0.6);
        return (
          <div key={st.label} className={`funnel-row ${total ? 'total' : 'loss'}`}>
            <div className="funnel-label">
              <strong>{st.label}</strong>
              <span className="muted small">{st.sub}</span>
            </div>
            <div className="funnel-track">
              <div className={`funnel-bar ${st.tone}`} style={{ width: `${w}%` }} />
            </div>
            <div className="funnel-value tab">{total ? fmtInt(st.v) : `− ${fmtInt(-st.v)}`}</div>
          </div>
        );
      })}
      <figcaption className="muted small">
        {fmtInt(q.received)} − {fmtInt(q.duplicates)} − {fmtInt(q.inverted)} = {fmtInt(q.treated.length)} filas tratadas. Valores del motor sobre {loteRows ? 'base + lote 07' : 'la base'}.
        <br />
        Observaciones en la base tratada: {Object.entries(q.counts).map(([k, n]) => `${k}: ${fmtInt(n)}`).join(' · ') || 'ninguna'}.
      </figcaption>
    </figure>
  );
}


function loteDiff(b: ReturnType<typeof computeEngine>, l: ReturnType<typeof computeEngine>) {
  const n = (x: number | null | undefined) => (x === undefined ? null : x);
  const i = (x: number | null) => fmtInt(x);
  const prevB = b.types.find((t) => t.tipo === 'Preventivo')?.cost ?? null;
  const prevL = l.types.find((t) => t.tipo === 'Preventivo')?.cost ?? null;
  const pB = b.pilots.find((p) => p.equipo === 'U-600-P-009');
  const pL = l.pilots.find((p) => p.equipo === 'U-600-P-009');
  return [
    { label: 'Filas recibidas', base: n(b.quality?.received), lote: n(l.quality?.received), fmt: i },
    { label: 'Duplicados exactos', base: n(b.quality?.duplicates), lote: n(l.quality?.duplicates), fmt: i },
    { label: 'Exclusiones cronológicas', base: n(b.quality?.inverted), lote: n(l.quality?.inverted), fmt: i },
    { label: 'Filas tratadas', base: n(b.quality?.treated.length), lote: n(l.quality?.treated.length), fmt: i },
    { label: 'Avisos cerrados', base: n(b.cohort?.avisos), lote: n(l.cohort?.avisos), fmt: i },
    { label: 'Detención (h)', base: n(b.cohort?.downtime.total), lote: n(l.cohort?.downtime.total), fmt: (x: number | null) => fmtNum(x, 1) },
    { label: 'Costo directo (CLP)', base: n(b.cohort?.cost.total), lote: n(l.cohort?.cost.total), fmt: (x: number | null) => fmtClp(x) },
    { label: 'Modos', base: n(b.cohort?.modes), lote: n(l.cohort?.modes), fmt: i },
    { label: 'Avisos pendientes', base: n(b.cohort?.pendingAvisos), lote: n(l.cohort?.pendingAvisos), fmt: i },
    { label: 'Costo preventivo elegible (CLP)', base: prevB, lote: prevL, fmt: (x: number | null) => fmtClp(x) },
    { label: 'Tasa U-600-P-009 (fallas/1.000 h)', base: pB?.rate.value ?? null, lote: pL?.rate.value ?? null, fmt: (x: number | null) => fmtNum(x, 6) },
    { label: 'Disponibilidad U-600-P-009', base: pB?.availability.value ?? null, lote: pL?.availability.value ?? null, fmt: (x: number | null) => fmtNum(x, 6) },
  ];
}

/** Los 25 campos tal como vienen en el CSV (con apóstrofes y formato original) junto a la copia tipificada. */
function RawRecord({ rec }: { rec: HistRecord }) {
  return (
    <div>
      <p className="small muted">
        {rec.file} · fila {rec.row} · valor original y copia tipificada
      </p>
      <dl className="raw-grid">
        {Object.keys(rec.raw).map((k) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>
              <code>{rec.raw[k] === '' ? '(vacío)' : rec.raw[k]}</code>
              {rec.t[k] !== rec.raw[k] && rec.raw[k] !== '' && <span className="muted small"> → {rec.t[k]}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
