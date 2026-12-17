import { useCallback, useEffect, useMemo, useState } from 'react';
import { computeEngine, computeView, fingerprint, applyLote, type Sources } from './core/engine';
import { NO_FILTERS, filterOptions, scopeLabel, type Filters } from './core/cohort';
import { exportProject, importProject, initialProject, caseDecisionsApply, type ProjectState } from './core/project';
import type { HistRecord } from './core/history';
import { loadCaseFiles, readUserFiles } from './io';
import { ROUTES, type Ctx, type Route } from './components/context';
import { Modal, Note, download, type Tone } from './components/ui';
import { Sidebar } from './components/layout/Sidebar';
import { ContextBar, Footer, PrintHeader, Toast } from './components/layout/Chrome';
import { MissingNote } from './components/layout/MissingNote';
import { DataPanel, type DataActions } from './components/DataPanel';
import { Resumen } from './components/views/Resumen';
import { RecordsTable } from './components/RecordsTable';
import { Datos } from './components/views/Datos';
import { Indicadores } from './components/views/Indicadores';
import { MalosActores } from './components/views/MalosActores';
import { Criticidad } from './components/views/Criticidad';
import { Planificacion } from './components/views/Planificacion';
import { Economia } from './components/views/Economia';
import { Validacion } from './components/views/Validacion';

type Status = 'cargando' | 'listo' | 'sin_fuentes';

function routeFromHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '').split('/')[0];
  return (ROUTES.find((r) => r.id === h)?.id ?? 'resumen') as Route;
}

const TITLES: Record<Route, { t: string; s: string }> = {
  resumen: { t: 'Resumen de planta', s: 'Del historial del CMMS a una decisión con respaldo técnico y económico.' },
  datos: { t: 'Datos', s: 'Fuentes, diccionario, calidad del historial y lote de prueba.' },
  indicadores: { t: 'Indicadores', s: 'Cohorte correctiva, tendencia e indicadores de los seis pilotos.' },
  'malos-actores': { t: 'Malos actores', s: 'Pareto por frecuencia, detención y costo; Jack Knife logarítmico.' },
  criticidad: { t: 'Criticidad y RCM', s: 'Matriz de riesgo, FMECA del piloto y rutas RCM documentadas.' },
  planificacion: { t: 'Planificación', s: 'Backlog, programa semanal simulado y orden de trabajo del activo del grupo.' },
  economia: { t: 'Economía', s: 'Seis tratamientos, beneficio neto estimado y fichas de seguimiento.' },
  validacion: { t: 'Validación', s: 'Concordancia con los libros Excel del grupo, registro de IA y pruebas automáticas.' },
};

export default function App() {
  const [status, setStatus] = useState<Status>('cargando');
  const [project, setProject] = useState<ProjectState>(() => initialProject());
  const [route, setRoute] = useState<Route>(routeFromHash);
  const [menu, setMenu] = useState(false);
  const [present, setPresent] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.presentacion = present ? '1' : '0';
  }, [present]);
  const [panel, setPanel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: Tone } | null>(null);
  const [records, setRecords] = useState<{ title: string; scope: string; recs: HistRecord[] } | null>(null);

  const notify = useCallback((msg: string, tone: Tone = 'ctx') => setToast({ msg, tone }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem('ga.sidebar');
      if (v !== null) return v === 'plegada';
    } catch {
      /* almacenamiento no disponible */
    }
    return typeof window !== 'undefined' && window.innerWidth < 1200 && window.innerWidth > 900;
  });
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem('ga.sidebar', c ? 'expandida' : 'plegada');
      } catch {
        /* sin persistencia */
      }
      return !c;
    });

  useEffect(() => {
    const on = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    document.title = `${TITLES[route].t} · Gestión de Activos`;
  }, [route]);

  const doLoadCase = useCallback(async () => {
    setBusy(true);
    setStatus((s) => (s === 'listo' ? s : 'cargando'));
    const { sources, missing } = await loadCaseFiles();
    setBusy(false);
    if (sources.length === 0) {
      setStatus('sin_fuentes');
      setPanel(true);
      return;
    }
    setProject(initialProject(sources));
    setStatus('listo');
    if (missing.length) notify(`Caso cargado sin ${missing.length} fuente(s). Revise «Datos».`, 'pend');
    else notify(sources.some((s) => s.kind === 'vista_previa') ? 'Caso cargado: vista previa con datos del Excel.' : 'Caso cargado con los CSV originales.', sources.some((s) => s.kind === 'vista_previa') ? 'pend' : 'ok');
  }, [notify]);

  useEffect(() => {
    doLoadCase();
  }, [doLoadCase]);

  const srcMap: Sources = useMemo(() => Object.fromEntries(project.sources.map((s) => [s.id, s])), [project.sources]);
  const loteText = srcMap['07']?.text;
  const loteApplied = !!loteText && project.lote.applied.includes(fingerprint(loteText));
  const engine = useMemo(() => (project.sources.length ? computeEngine(srcMap, loteApplied) : null), [srcMap, loteApplied, project.sources.length]);
  const view = useMemo(() => (engine ? computeView(engine, project.filters) : null), [engine, project.filters]);
  const plant = useMemo(() => (engine ? computeView(engine, NO_FILTERS) : null), [engine]);
  const pumps = useMemo(() => (engine ? computeView(engine, { ...NO_FILTERS, familia: 'Bomba centrífuga' }) : null), [engine]);
  const opts = useMemo(() => (engine?.quality ? filterOptions(engine.cohort!.candidates, project.filters) : { areas: [], familias: [], equipos: [] }), [engine, project.filters]);

  const kinds = new Set(project.sources.map((s) => s.kind));
  const dataLabel = kinds.has('vista_previa') ? 'Vista previa con datos del Excel' : kinds.has('usuario') ? 'CSV cargados por el usuario' : 'CSV originales del caso';
  const caseApplies = caseDecisionsApply(engine?.assets?.map((a) => a.equipo) ?? null);

  const go = useCallback((r: Route) => {
    window.location.hash = `#/${r}`;
    setMenu(false);
    window.scrollTo({ top: 0 });
  }, []);
  const update = useCallback((fn: (p: ProjectState) => ProjectState) => setProject(fn), []);
  const setFilters = (f: Filters) => setProject((p) => ({ ...p, filters: f }));

  const actions: DataActions = {
    loadCase: () => {
      doLoadCase();
      setPanel(false);
    },
    loadUser: async (files) => {
      setBusy(true);
      const { sources, unknown } = await readUserFiles(files);
      setBusy(false);
      if (!sources.length) {
        notify(`No se reconoció ningún archivo 00_–07_. ${unknown.join(', ')}`, 'crit');
        return;
      }
      setProject(initialProject(sources));
      setStatus('listo');
      setPanel(false);
      notify(`${sources.length} archivo(s) cargado(s) localmente.${unknown.length ? ` Ignorados: ${unknown.join(', ')}.` : ''}`, 'ok');
    },
    applyLote: () => {
      if (!loteText) return notify('No hay lote 07 en las fuentes cargadas.', 'pend');
      const r = applyLote(project.lote, loteText);
      if (!r.changed) return notify('El lote 07 ya está aplicado: reaplicarlo no cambia los resultados.', 'ctx');
      setProject((p) => ({ ...p, lote: r.state }));
      setPanel(false);
      notify('Lote 07 aplicado a una copia del historial. Estado: Base + lote.', 'sim');
    },
    restoreBase: () => {
      setProject((p) => ({ ...p, lote: { applied: [] } }));
      setPanel(false);
      notify('Base restaurada: el lote 07 ya no participa en los cálculos.', 'ok');
    },
    exportJson: () => {
      download(`proyecto_gestion_activos_${new Date().toISOString().slice(0, 10)}.json`, exportProject(project), 'application/json');
      notify('Proyecto exportado (JSON con fuentes, decisiones, supuestos, filtros, programa y lote).', 'ok');
    },
    importJson: async (file) => {
      const r = importProject(await file.text());
      if (!r.ok) return notify(`No se pudo abrir el proyecto: ${r.errors.join(' ')}`, 'crit');
      setProject(r.project);
      setStatus('listo');
      setPanel(false);
      notify(`Proyecto abierto.${r.warnings.length ? ' ' + r.warnings.join(' ') : ''}`, r.warnings.length ? 'pend' : 'ok');
    },
  };

  const ctx: Ctx | null = engine
    ? { engine, view, plant, pumps, project, update, go, notify, showRecords: (title, scope, recs) => setRecords({ title, scope, recs }), dataLabel, loteApplied, caseApplies }
    : null;

  const filtered = !!(project.filters.area || project.filters.familia || project.filters.equipo);
  const T = route === 'resumen' && filtered ? { ...TITLES.resumen, t: 'Resumen filtrado' } : TITLES[route];

  return (
    <div className={`shell ${collapsed ? 'shell-collapsed' : ''} ${present ? 'presentacion' : ''}`}>
      <Sidebar
        route={route}
        present={engine ? engine.present : null}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        mobileOpen={menu}
        onToggleMobile={() => setMenu(!menu)}
        onNavigate={() => setMenu(false)}
      />

      <main className="main" id="contenido">
        <PrintHeader title={T.t} scope={scopeLabel(project.filters)} dataLabel={status === 'listo' ? dataLabel : 'sin fuentes'} estado={loteApplied ? 'Base + lote' : 'Base'} />
        <header className="page-head">
          <h1>{T.t}</h1>
          <p>{T.s}</p>
        </header>

        <ContextBar loteApplied={loteApplied} dataLabel={dataLabel} preview={kinds.has('vista_previa')} ready={status === 'listo'} onLoad={() => setPanel(true)} present={present} onPresent={() => setPresent((x) => !x)} route={route}>
          {status === 'listo' && engine?.quality && (
            <div className="filters" role="search" aria-label="Filtros del historial">
              <label>
                <span>Área</span>
                <select value={project.filters.area} onChange={(e) => setFilters({ area: e.target.value, familia: '', equipo: '' })}>
                  <option value="">Todas</option>
                  {opts.areas.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Familia</span>
                <select value={project.filters.familia} onChange={(e) => setFilters({ ...project.filters, familia: e.target.value, equipo: '' })}>
                  <option value="">Todas</option>
                  {opts.familias.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                <span>Equipo</span>
                <select value={project.filters.equipo} onChange={(e) => setFilters({ ...project.filters, equipo: e.target.value })}>
                  <option value="">Todos</option>
                  {opts.equipos.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <button className="btn" type="button" onClick={() => setFilters(NO_FILTERS)} disabled={!filtered}>
                Limpiar filtros
              </button>
              <span className="scope">Alcance: {scopeLabel(project.filters)}</span>
            </div>
          )}
        </ContextBar>

        {status === 'cargando' && (
          <div className="empty loading" role="status" aria-live="polite" aria-busy="true">
            <span className="spinner" aria-hidden="true" />
            Cargando el caso: leyendo los ocho CSV y calculando indicadores en el navegador…
          </div>
        )}
        {status === 'listo' && engine && <MissingNote route={route} present={engine.present} />}
        {status === 'sin_fuentes' && (
          <div className="stack">
            <Note tone="pend">
              <strong>No se encontraron fuentes.</strong> Copie los ocho CSV de Adjuntos_CMMS en <code>public/data/</code> o use «Cargar mis CSV» para seleccionarlos desde su equipo. Los archivos se procesan en este navegador.
            </Note>
            <section className="card">
              <DataPanel engine={null} loteApplied={false} actions={actions} busy={busy} />
            </section>
          </div>
        )}
        {status === 'listo' && ctx && (
          <div key={present ? 'p' : 'n'} className="view-wrap">
            {route === 'resumen' && <Resumen ctx={ctx} />}
            {route === 'datos' && <Datos ctx={ctx} />}
            {route === 'indicadores' && <Indicadores ctx={ctx} />}
            {route === 'malos-actores' && <MalosActores ctx={ctx} />}
            {route === 'criticidad' && <Criticidad ctx={ctx} />}
            {route === 'planificacion' && <Planificacion ctx={ctx} />}
            {route === 'economia' && <Economia ctx={ctx} />}
            {route === 'validacion' && <Validacion ctx={ctx} />}
          </div>
        )}
        <Footer dataLabel={status === 'listo' ? dataLabel : 'sin fuentes'} />
      </main>

      <Modal open={panel} onClose={() => setPanel(false)} title="Cargar datos" subtitle={`Estado actual: ${loteApplied ? 'Base + lote' : 'Base'} · ${status === 'listo' ? dataLabel : 'sin fuentes'}`}>
        <DataPanel engine={engine} loteApplied={loteApplied} actions={actions} busy={busy} />
      </Modal>
      <Modal open={!!records} onClose={() => setRecords(null)} title={records?.title ?? ''} subtitle={records?.scope}>
        {records && <RecordsTable recs={records.recs} file="registros_modo.csv" />}
      </Modal>
      {toast && <Toast msg={toast.msg} tone={toast.tone} onClose={closeToast} />}
    </div>
  );
}
