import type { HistRecord } from '../core/history';
import { fmtInt, fmtNum } from '../core/format';
import { DataTable } from './ui';

/** Registros de origen con archivo y fila, descargables. */
export function RecordsTable({ recs, file }: { recs: HistRecord[]; file: string }) {
  return (
    <DataTable
      tall
      limit={200}
      rows={recs}
      file={file}
      rowKey={(r) => r.id}
      caption="Registros de origen"
      cols={[
        { key: 'f', label: 'Archivo', nowrap: true, render: (r) => r.file },
        { key: 'r', label: 'Fila', num: true, render: (r) => r.row },
        { key: 'ot', label: 'OT', nowrap: true, render: (r) => r.ot },
        { key: 'av', label: 'Aviso', nowrap: true, render: (r) => r.aviso || '—' },
        { key: 'eq', label: 'Equipo', nowrap: true, render: (r) => r.equipo },
        { key: 'cr', label: 'Creación', nowrap: true, render: (r) => r.t['Fecha_creación'].replace(/-/g, '/') },
        { key: 'fi', label: 'Fin', nowrap: true, render: (r) => (r.t['Fecha_fin'] ? r.t['Fecha_fin'].replace(/-/g, '/') : 'Sin fin') },
        { key: 'es', label: 'Estado', nowrap: true, render: (r) => r.estado },
        { key: 'mo', label: 'Modo', minWidth: 180, render: (r) => r.modo || '—' },
        { key: 'dt', label: 'Detención h', num: true, render: (r) => (r.downtime.status === 'ok' ? fmtNum(r.downtime.value, 1) : 'Sin dato'), csv: (r) => r.t['Downtime_h'] },
        { key: 'co', label: 'Costo CLP', num: true, render: (r) => (r.costo.status === 'ok' ? fmtInt(r.costo.value) : 'Sin dato'), csv: (r) => r.t['Costo_total_CLP'] },
      ]}
    />
  );
}

