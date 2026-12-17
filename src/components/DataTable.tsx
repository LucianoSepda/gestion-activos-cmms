import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, Download, Rows3, Rows4, Search } from 'lucide-react';
import { toCsv } from '../core/csv';

export interface Col<T> {
  key: string;
  label: string;
  /** Número: alineado a la derecha, dígitos tabulares, sin cortes de línea. */
  num?: boolean;
  /** No cortar el contenido (identificadores, fechas). */
  nowrap?: boolean;
  /** Ancho mínimo en px; evita columnas que parten el texto palabra por palabra. */
  minWidth?: number;
  render: (row: T) => ReactNode;
  /** Valor sin formato para la descarga CSV (precisión completa). */
  csv?: (row: T) => string | number | null;
  /** Texto para el buscador si difiere del CSV. */
  search?: (row: T) => string;
  /** Información adicional para la ayuda del encabezado. */
  title?: string;
}

export function textOf(n: ReactNode): string {
  if (n === null || n === undefined || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(textOf).join(' ');
  if (typeof n === 'object' && 'props' in (n as object)) return textOf((n as { props: { children?: ReactNode } }).props.children);
  return '';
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

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Tabla reutilizable: encabezado fijo, primera columna fija en desplazamiento
 * horizontal, anchos mínimos, filas cebra, densidad, buscador, conteo, fila
 * expandible y descarga CSV con valores sin formato.
 */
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
  expand,
  expandLabel = 'Ver evidencia',
  expandName,
  toolbar,
  searchable,
  stickyFirst = true,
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
  /** Contenido de la fila expandible (evidencia, registro original). */
  expand?: (r: T) => ReactNode;
  expandLabel?: string;
  /** Texto que identifica la fila en el nombre accesible del botón de expandir. */
  expandName?: (r: T) => string;
  /** Controles adicionales (filtros) en la barra de la tabla. */
  toolbar?: ReactNode;
  /** Buscador por texto; por defecto activo con más de 8 filas. */
  searchable?: boolean;
  stickyFirst?: boolean;
}) {
  const [all, setAll] = useState(false);
  const [q, setQ] = useState('');
  const [dense, setDense] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const canSearch = searchable ?? rows.length > 8;

  const haystack = useMemo(
    () => (canSearch ? rows.map((r) => norm(cols.map((c) => (c.search ? c.search(r) : c.csv ? String(c.csv(r) ?? '') : textOf(c.render(r)))).join(' '))) : []),
    [rows, cols, canSearch],
  );
  const filtered = useMemo(() => {
    const t = norm(q.trim());
    if (!t) return rows;
    return rows.filter((_, i) => haystack[i].includes(t));
  }, [rows, haystack, q]);
  const shown = limit && !all ? filtered.slice(0, limit) : filtered;
  const showTools = !!(file || toolbar || canSearch || (limit > 0 && rows.length > limit));
  const toggle = (k: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  return (
    <div className="dt">
      {showTools && (
        <div className="table-tools">
          <div className="row">
            {canSearch && (
              <label className="dt-search">
                <Search size={16} aria-hidden="true" />
                <span className="sr-only">Buscar en la tabla</span>
                <input type="search" value={q} placeholder="Buscar…" onChange={(e) => setQ(e.target.value)} />
              </label>
            )}
            {toolbar}
            <span className="muted small tab" aria-live="polite">
              {filtered.length === rows.length ? `${rows.length.toLocaleString('es-CL')} ${rows.length === 1 ? 'registro' : 'registros'}` : `${filtered.length.toLocaleString('es-CL')} de ${rows.length.toLocaleString('es-CL')} registros`}
              {limit > 0 && filtered.length > limit && !all ? ` · se muestran ${limit}` : ''}
            </span>
          </div>
          <div className="row">
            {limit > 0 && filtered.length > limit && (
              <button className="btn" type="button" onClick={() => setAll(!all)}>
                {all ? `Mostrar ${limit}` : 'Mostrar todos'}
              </button>
            )}
            <button className="btn btn-icon" type="button" onClick={() => setDense(!dense)} aria-pressed={dense} title={dense ? 'Densidad cómoda' : 'Densidad compacta'}>
              {dense ? <Rows3 size={16} aria-hidden="true" /> : <Rows4 size={16} aria-hidden="true" />}
              <span>{dense ? 'Cómoda' : 'Compacta'}</span>
            </button>
            {file && (
              <button
                className="btn"
                type="button"
                onClick={() =>
                  download(
                    file,
                    toCsv(
                      cols.map((c) => c.label),
                      filtered.map((r) => cols.map((c) => (c.csv ? c.csv(r) : textOf(c.render(r))))),
                    ),
                  )
                }
              >
                <Download size={16} aria-hidden="true" />
                Descargar CSV
              </button>
            )}
          </div>
        </div>
      )}
      <div className={`table-wrap ${tall ? 'tall' : ''}`} tabIndex={0} role="region" aria-label={caption ?? 'Tabla'}>
        <table className={`${dense ? 'dense' : ''} ${stickyFirst ? 'sticky-first' : ''}`}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} className={c.num ? 'num' : undefined} scope="col" style={c.minWidth ? { minWidth: c.minWidth } : undefined} title={c.title}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={cols.length} className="muted">
                  {q ? 'Ningún registro coincide con la búsqueda.' : empty}
                </td>
              </tr>
            )}
            {shown.map((r, i) => {
              const k = rowKey(r, i);
              const isOpen = open.has(k);
              return (
                <Fragment key={k}>
                  <tr className={[selected?.(r) ? 'sel' : '', isOpen ? 'open' : ''].join(' ').trim() || undefined}>
                    {cols.map((c, j) => (
                      <td key={c.key} className={c.num ? 'num' : c.nowrap ? 'nowrap' : undefined} style={c.minWidth ? { minWidth: c.minWidth } : undefined}>
                        {j === 0 && expand ? (
                          <span className="dt-first">
                            <button className="dt-expand" type="button" aria-expanded={isOpen} aria-label={`${expandLabel}: ${expandName ? expandName(r) : textOf(cols[1] ? cols[1].render(r) : c.render(r))}`} onClick={() => toggle(k)}>
                              {isOpen ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                            </button>
                            {c.render(r)}
                          </span>
                        ) : (
                          c.render(r)
                        )}
                      </td>
                    ))}
                  </tr>
                  {expand && isOpen && (
                    <tr className="dt-detail">
                      <td colSpan={cols.length}>
                        <div className="dt-detail-body">{expand(r)}</div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
