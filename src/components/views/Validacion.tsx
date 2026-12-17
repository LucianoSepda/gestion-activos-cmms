import { useMemo, useState } from 'react';
import type { Ctx } from '../context';
import { Card, Badge, DataTable, Note, Seg, type BadgeVariant } from '../ui';
import { computeEngine, type Sources } from '../../core/engine';
import { compare, platformValues, type ConcordanceRow, type Estado } from '../../core/validation';
import { REFERENCE } from '../../reference/excelReference';
import { fmtExact } from '../../core/format';

const VARIANT: Record<Estado, BadgeVariant> = { Coincide: 'coincide', Difiere: 'difiere', Pendiente: 'pendiente' };
const show = (x: unknown) => (typeof x === 'number' ? fmtExact(x) : x === null || x === undefined ? '—' : String(x));

export function Validacion({ ctx }: { ctx: Ctx }) {
  const { project } = ctx;
  const [ver, setVer] = useState<'todas' | 'Base' | 'Base + lote 07'>('todas');
  const srcMap: Sources = useMemo(() => Object.fromEntries(project.sources.map((s) => [s.id, s])), [project.sources]);
  const preview = project.sources.some((s) => s.kind === 'vista_previa');
  const fuente = preview ? 'Vista previa Excel' : project.sources.some((s) => s.kind === 'usuario') ? 'CSV del usuario' : 'CSV originales';

  const rows: ConcordanceRow[] = useMemo(() => {
    // Ambas versiones se calculan siempre desde las fuentes, con el programa propuesto del proyecto.
    const vb = platformValues(computeEngine(srcMap, false), project.schedule);
    const vl = platformValues(computeEngine(srcMap, true), project.schedule);
    return REFERENCE.map((r) => compare(r, (r.version === 'Base' ? vb : vl)[r.id], `${fuente} · ${r.version}`));
  }, [srcMap, project.schedule, fuente]);
  const shown = ver === 'todas' ? rows : rows.filter((r) => r.version === ver);
  const count = (e: Estado) => rows.filter((r) => r.estado === e).length;

  return (
    <div className="stack">
      <Card
        title="Concordancia con el libro de referencia"
        scope={`Valores calculados por el motor antes de formatear · fuentes: ${fuente}`}
        actions={<Seg label="Versión" value={ver} onChange={setVer} options={[{ id: 'todas', label: 'Todas' }, { id: 'Base', label: 'Base' }, { id: 'Base + lote 07', label: 'Base + lote' }]} />}
      >
        <div className="row" style={{ marginBottom: 12 }}>
          <Badge variant="coincide">Coincide {count('Coincide')}</Badge>
          <Badge variant="difiere">Difiere {count('Difiere')}</Badge>
          <Badge variant="pendiente">Pendiente {count('Pendiente')}</Badge>
        </div>
        {preview && (
          <Note tone="pend">
            <strong>Concordancia con CSV originales: Pendiente.</strong> Esta tabla compara cálculos hechos sobre la vista previa extraída del Excel. Repita la comparación copiando los ocho CSV de Adjuntos_CMMS en{' '}
            <code>public/data/</code>.
          </Note>
        )}
        <DataTable
          tall
          rows={shown}
          rowKey={(r) => `${r.version}-${r.id}`}
          file="concordancia_excel_plataforma.csv"
          caption="Tabla de concordancia"
          cols={[
            { key: 'p', label: 'Prueba', render: (r) => r.prueba },
            { key: 'f', label: 'Fuente y versión', render: (r) => r.fuente },
            { key: 'fi', label: 'Filtro', render: (r) => r.filtro },
            { key: 'u', label: 'Unidad', render: (r) => r.unidad },
            { key: 'x', label: 'Referencia Excel', num: true, render: (r) => show(r.excel), csv: (r) => r.excel },
            { key: 'c', label: 'Valor calculado', num: true, render: (r) => show(r.calculado), csv: (r) => r.calculado },
            { key: 'd', label: 'Diferencia', num: true, render: (r) => (r.diferencia === null ? '—' : r.diferencia === 0 ? '0' : r.diferencia.toExponential(2).replace('.', ',')), csv: (r) => r.diferencia },
            { key: 't', label: 'Tolerancia', num: true, render: (r) => (r.tolerancia === 0 ? 'Exacta' : r.tolerancia.toExponential(0).replace('.', ',')), csv: (r) => r.tolerancia },
            { key: 'ev', label: 'Evidencia', render: (r) => `${r.hoja} · ${r.evidencia}` },
            { key: 'e', label: 'Estado', render: (r) => <Badge variant={VARIANT[r.estado]} />, csv: (r) => r.estado },
          ]}
        />
        <p className="muted small" style={{ marginTop: 8 }}>
          Conteos, claves, decisiones y costos históricos enteros exigen igualdad exacta; horas, tasas y cortes usan tolerancia absoluta 0,000001. Los valores de referencia viven solo en <code>src/reference/excelReference.ts</code> y en las
          pruebas; ninguna tarjeta, gráfico o recomendación los usa.
        </p>
      </Card>

      <Card title="Pruebas automáticas" scope="Vitest · se ejecutan con npm test, fuera del navegador">
        <DataTable
          rows={[
            ['tests/concordancia.test.ts', 'Controles base y base + lote, pilotos, bombas, programa, economía y rutas RCM contra la referencia'],
            ['tests/importacion.test.ts', 'BOM, comillas, apóstrofe inicial, identificadores como texto, fechas sin zona horaria, vacío vs cero, duplicados, cronología, detención > duración'],
            ['tests/motor.test.ts', 'Filtros, filtro sin resultados, avisos distintos y modos incompatibles, acumulados, «Otros», empates, igualdad con el corte, denominadores cero, eventos abiertos, fuentes faltantes, lote idempotente'],
            ['tests/planificacion.test.ts', 'Programa propuesto, superposición TF-01 + TF-02, concurrencia por intervalos, preparación, plazo, turno y duración continua'],
            ['tests/proyecto.test.ts', 'Exportar y reabrir JSON con fuentes, decisiones, supuestos (cero y vacío), filtros, programa y lote; esquema inválido; otro caso'],
          ]}
          rowKey={(r) => r[0]}
          caption="Pruebas"
          cols={[
            { key: 'a', label: 'Archivo', render: (r) => <code>{r[0]}</code>, csv: (r) => r[0] },
            { key: 'b', label: 'Cubre', render: (r) => r[1] },
          ]}
        />
        <p className="muted small" style={{ marginTop: 8 }}>
          El resultado de cada ejecución se informa en la terminal; esta vista no declara aprobadas pruebas que no se ejecutaron aquí. Registro de uso de IA: <code>documentacion/Registro_IA.md</code>.
        </p>
      </Card>
    </div>
  );
}
