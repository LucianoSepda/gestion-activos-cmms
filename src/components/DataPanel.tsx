import { useRef } from 'react';
import type { Engine } from '../core/engine';
import { SOURCES } from '../core/sources';
import { Badge, Note } from './ui';

export interface DataActions {
  loadCase: () => void;
  loadUser: (files: FileList) => void;
  applyLote: () => void;
  restoreBase: () => void;
  exportJson: () => void;
  importJson: (file: File) => void;
}

export function DataPanel({ engine, loteApplied, actions, busy }: { engine: Engine | null; loteApplied: boolean; actions: DataActions; busy: boolean }) {
  const csvRef = useRef<HTMLInputElement>(null);
  const jsonRef = useRef<HTMLInputElement>(null);
  const has07 = engine?.present.has('07') && engine.present.has('00');
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="grid two" style={{ gap: 16 }}>
        <section>
          <h3>Fuentes</h3>
          <p className="muted small">«Cargar caso» lee los CSV de <code>data/</code> (o la vista previa del Excel si faltan). «Cargar mis CSV» lee archivos locales en este navegador: no se suben a ningún servidor.</p>
          <div className="row">
            <button className="btn" type="button" onClick={actions.loadCase} disabled={busy}>
              Cargar caso
            </button>
            <button className="btn" type="button" onClick={() => csvRef.current?.click()} disabled={busy}>
              Cargar mis CSV
            </button>
            <input
              ref={csvRef}
              type="file"
              accept=".csv,text/csv"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files?.length) actions.loadUser(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>
            Nombres esperados: 00_Descarga_CMMS.csv … 07_Lote_prueba.csv (se reconocen por el prefijo 00_–07_). Separador coma, UTF-8 con o sin BOM.
          </p>
        </section>
        <section>
          <h3>Lote 07 y proyecto</h3>
          <p className="muted small">El lote se agrega a una copia del historial. Reaplicarlo no vuelve a sumar registros. «Restaurar base» quita el lote.</p>
          <div className="row">
            <button className="btn" type="button" onClick={actions.applyLote} disabled={busy || !has07}>
              Aplicar lote 07
            </button>
            <button className="btn" type="button" onClick={actions.restoreBase} disabled={busy || !loteApplied}>
              Restaurar base
            </button>
          </div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn" type="button" onClick={actions.exportJson} disabled={busy || !engine}>
              Exportar proyecto (JSON)
            </button>
            <button className="btn" type="button" onClick={() => jsonRef.current?.click()} disabled={busy}>
              Abrir proyecto (JSON)
            </button>
            <input
              ref={jsonRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) actions.importJson(f);
                e.target.value = '';
              }}
            />
          </div>
        </section>
      </div>
      {engine && (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Estado de las fuentes</caption>
            <thead>
              <tr>
                <th>Archivo</th>
                <th>Estado</th>
                <th className="num">Filas</th>
                <th>Si falta, no se calcula</th>
              </tr>
            </thead>
            <tbody>
              {engine.statuses.map((s) => (
                <tr key={s.id}>
                  <td>{s.file}</td>
                  <td>
                    {!s.present ? (
                      <Badge tone="crit">Ausente</Badge>
                    ) : s.missingFields.length ? (
                      <Badge tone="crit">Campos faltantes</Badge>
                    ) : s.kind === 'vista_previa' ? (
                      <Badge variant="vista-previa">Vista previa Excel</Badge>
                    ) : s.kind === 'usuario' ? (
                      <Badge tone="ctx">Cargado</Badge>
                    ) : (
                      <Badge tone="ok">Original</Badge>
                    )}
                  </td>
                  <td className="num">{s.rows ?? '—'}</td>
                  <td className="small">{SOURCES.find((d) => d.id === s.id)!.usedFor.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!engine && <Note tone="pend">Aún no hay fuentes cargadas.</Note>}
    </div>
  );
}
