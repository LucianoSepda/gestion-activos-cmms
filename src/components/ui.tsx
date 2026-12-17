import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Calculator,
  Circle,
  CircleArrowRight,
  CircleCheck,
  CircleHelp,
  CircleSlash,
  CircleX,
  ClipboardX,
  Clock,
  Database,
  FileSpreadsheet,
  FlaskConical,
  Info,
  Layers,
  OctagonAlert,
  ShieldAlert,
  ShieldCheck,
  ShieldHalf,
  Sigma,
  Siren,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import { toCsv } from '../core/csv';

export type Tone = 'neutral' | 'ctx' | 'ok' | 'sim' | 'pend' | 'crit';

const TONE_ICON: Record<Tone, LucideIcon> = { neutral: Circle, ctx: Info, ok: CircleCheck, sim: FlaskConical, pend: Clock, crit: TriangleAlert };

/** Variantes con significado fijo: el mismo estado se ve igual en toda la aplicación. */
export const BADGE_VARIANTS = {
  coincide: { tone: 'ok', icon: CircleCheck, label: 'Coincide' },
  difiere: { tone: 'crit', icon: CircleX, label: 'Difiere' },
  pendiente: { tone: 'pend', icon: Clock, label: 'Pendiente' },
  cumple: { tone: 'ok', icon: CircleCheck, label: 'Cumple' },
  'no-cumple': { tone: 'crit', icon: CircleX, label: 'No cumple' },
  bajo: { tone: 'ok', icon: ShieldCheck, label: 'Bajo' },
  medio: { tone: 'ctx', icon: ShieldHalf, label: 'Medio' },
  alto: { tone: 'pend', icon: ShieldAlert, label: 'Alto' },
  critico: { tone: 'crit', icon: OctagonAlert, label: 'Crítico' },
  escalar: { tone: 'crit', icon: Siren, label: 'Escalar a revisión técnica' },
  'sin-ejecucion': { tone: 'pend', icon: ClipboardX, label: 'Sin registros de ejecución' },
  'vista-previa': { tone: 'pend', icon: FileSpreadsheet, label: 'Vista previa con datos del Excel' },
  simulacion: { tone: 'sim', icon: FlaskConical, label: 'Simulación' },
  estimacion: { tone: 'sim', icon: Calculator, label: 'Estimación' },
  'no-estimable': { tone: 'neutral', icon: CircleSlash, label: 'No estimable' },
  base: { tone: 'ctx', icon: Database, label: 'Base' },
  'base-lote': { tone: 'sim', icon: Layers, label: 'Base + lote' },
  // Naturaleza del contenido (contorno)
  fuente: { tone: 'outline', icon: Database, label: 'Dato de fuente' },
  calculo: { tone: 'outline', icon: Sigma, label: 'Cálculo' },
  decision: { tone: 'outline', icon: CircleArrowRight, label: 'Decisión propuesta' },
  supuesto: { tone: 'outline', icon: CircleHelp, label: 'Supuesto por comprobar' },
} as const satisfies Record<string, { tone: Tone | 'outline'; icon: LucideIcon; label: string }>;
export type BadgeVariant = keyof typeof BADGE_VARIANTS;

export const RISK_VARIANT: Record<string, BadgeVariant> = { Bajo: 'bajo', Medio: 'medio', Alto: 'alto', Crítico: 'critico' };

/**
 * Insignia única: ícono + texto, nunca solo color.
 * Use `variant` para estados con significado fijo o `tone` para estados descriptivos.
 */
export function Badge({ variant, tone, children, title, icon }: { variant?: BadgeVariant; tone?: Tone; children?: ReactNode; title?: string; icon?: LucideIcon }) {
  const v = variant ? BADGE_VARIANTS[variant] : null;
  const t = v ? v.tone : tone ?? 'neutral';
  const Icon = icon ?? (v ? v.icon : TONE_ICON[t as Tone]);
  return (
    <span className={`chip ${t}`} title={title}>
      <Icon size={14} strokeWidth={2.25} aria-hidden="true" className="chip-icon" />
      {children ?? v?.label}
    </span>
  );
}

export function Card({ title, scope, actions, children, id }: { title: ReactNode; scope?: ReactNode; actions?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="card" id={id} aria-label={typeof title === 'string' ? title : undefined}>
      <div className="card-head">
        <div style={{ minWidth: 0 }}>
          <h2>{title}</h2>
          {scope && <div className="scope">{scope}</div>}
        </div>
        {actions && <div className="row">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Note({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <div className={`note ${tone === 'neutral' ? '' : tone}`}>{children}</div>;
}

export function Seg<T extends string>({ options, value, onChange, label }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, drawer }: { open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode; drawer?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`modal ${drawer ? 'drawer' : ''}`} onClose={onClose} onCancel={onClose} aria-label={typeof title === 'string' ? title : undefined}>
      {open && (
        <>
          <div className="modal-head">
            <div>
              <h2>{title}</h2>
              {subtitle && <div className="muted small">{subtitle}</div>}
            </div>
            <button className="btn" type="button" onClick={onClose} aria-label="Cerrar">
              <X size={16} aria-hidden="true" />
              Cerrar
            </button>
          </div>
          <div className="modal-body">{children}</div>
        </>
      )}
    </dialog>
  );
}

export function download(name: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface Col<T> {
  key: string;
  label: string;
  num?: boolean;
  nowrap?: boolean;
  render: (row: T) => ReactNode;
  /** Valor sin formato para la descarga CSV. */
  csv?: (row: T) => string | number | null;
}

export function DataTable<T>({
  rows,
  cols,
  file,
  limit = 0,
  rowKey,
  selected,
  caption,
  tall,
  empty = 'Sin registros en este alcance.',
}: {
  rows: T[];
  cols: Col<T>[];
  file?: string;
  limit?: number;
  rowKey: (r: T, i: number) => string;
  selected?: (r: T) => boolean;
  caption?: string;
  tall?: boolean;
  empty?: string;
}) {
  const [all, setAll] = useState(false);
  const shown = limit && !all ? rows.slice(0, limit) : rows;
  return (
    <div>
      {(file || (limit > 0 && rows.length > limit)) && (
        <div className="table-tools">
          <span className="muted small">
            {rows.length.toLocaleString('es-CL')} {rows.length === 1 ? 'registro' : 'registros'}
            {limit > 0 && rows.length > limit && !all ? ` · se muestran ${limit}` : ''}
          </span>
          <div className="row">
            {limit > 0 && rows.length > limit && (
              <button className="btn" type="button" onClick={() => setAll(!all)}>
                {all ? `Mostrar ${limit}` : 'Mostrar todos'}
              </button>
            )}
            {file && (
              <button
                className="btn"
                type="button"
                onClick={() =>
                  download(
                    file,
                    toCsv(
                      cols.map((c) => c.label),
                      rows.map((r) => cols.map((c) => (c.csv ? c.csv(r) : textOf(c.render(r))))),
                    ),
                  )
                }
              >
                Descargar CSV
              </button>
            )}
          </div>
        </div>
      )}
      <div className={`table-wrap ${tall ? 'tall' : ''}`}>
        <table>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} className={c.num ? 'num' : undefined} scope="col">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={cols.length} className="muted">
                  {empty}
                </td>
              </tr>
            )}
            {shown.map((r, i) => (
              <tr key={rowKey(r, i)} className={selected?.(r) ? 'sel' : undefined}>
                {cols.map((c) => (
                  <td key={c.key} className={c.num ? 'num' : c.nowrap ? 'nowrap' : undefined}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function textOf(n: ReactNode): string {
  if (n === null || n === undefined || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(textOf).join('');
  if (typeof n === 'object' && 'props' in (n as object)) return textOf((n as { props: { children?: ReactNode } }).props.children);
  return '';
}

export function Estimate({ e, fmt }: { e: { status: string; value: number | null; reason?: string }; fmt: (n: number) => string }) {
  if (e.status === 'ok' && e.value !== null) return <>{fmt(e.value)}</>;
  return (
    <span title={e.reason}>
      <Badge variant="no-estimable">{e.status === 'sin_finito' ? 'Sin estimación finita' : 'No estimable'}</Badge>
      <div className="muted small" style={{ whiteSpace: 'normal' }}>
        {e.reason}
      </div>
    </span>
  );
}
