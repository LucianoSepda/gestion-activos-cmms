import { useEffect } from 'react';
import { CalendarRange, FileCheck, Maximize2, Minimize2, Printer, Upload, X } from 'lucide-react';
import { ROUTES, type Route } from '../context';
import { Badge, type Tone } from '../ui';
import { EQUIPO } from '../../config/equipo';
import { SCHEMA_VERSION } from '../../core/project';

/** Barra de contexto fija: período, estado del historial, origen de datos y carga. */
export function ContextBar({
  loteApplied,
  dataLabel,
  preview,
  ready,
  onLoad,
  present,
  onPresent,
  route,
  children,
}: {
  loteApplied: boolean;
  dataLabel: string;
  preview: boolean;
  ready: boolean;
  onLoad: () => void;
  present: boolean;
  onPresent: () => void;
  route: Route;
  children?: React.ReactNode;
}) {
  return (
    <div className="contextbar" role="region" aria-label="Contexto de los datos">
      <div className="context-row">
        <Badge tone="neutral" icon={CalendarRange}>Período 01/01/2025 – 31/12/2025</Badge>
        <Badge variant={loteApplied ? 'base-lote' : 'base'} title="Estado del historial" />
        {ready && (preview ? <Badge variant="vista-previa" /> : <Badge tone="ok" icon={FileCheck}>{dataLabel}</Badge>)}
        <span className="spacer" />
        <button className="btn btn-icon" type="button" onClick={() => window.print()} title="Imprimir esta vista en A4 (también Ctrl/Cmd + P)">
          <Printer size={16} aria-hidden="true" />
          <span>Imprimir</span>
        </button>
        <button className="btn btn-icon" type="button" onClick={onPresent} aria-pressed={present} title="Oculta la barra lateral y amplía texto y gráficos para grabar">
          {present ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
          <span>{present ? 'Salir de presentación' : 'Modo presentación'}</span>
        </button>
        <button className="btn" type="button" onClick={onLoad}>
          <Upload size={16} aria-hidden="true" />
          Cargar datos
        </button>
      </div>
      {present && (
        <nav className="present-nav" aria-label="Vistas (modo presentación)">
          {ROUTES.map((r, i) => (
            <a key={r.id} href={`#/${r.id}`} aria-current={route === r.id ? 'page' : undefined}>
              {i + 1}. {r.label}
            </a>
          ))}
        </nav>
      )}
      {children}
    </div>
  );
}

/** Aviso superior que se cierra solo a los 4 s o con su botón. */
export function Toast({ msg, tone, onClose }: { msg: string; tone: Tone; onClose: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onClose, 4000);
    return () => window.clearTimeout(t);
  }, [msg, onClose]);
  return (
    <div className={`toast note ${tone === 'neutral' ? '' : tone}`} role="status" aria-live="polite">
      <span>{msg}</span>
      <button className="toast-close" type="button" onClick={onClose} aria-label="Cerrar aviso">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function Footer({ dataLabel }: { dataLabel: string }) {
  const parts = [EQUIPO.institucion, EQUIPO.carrera, EQUIPO.curso, String(EQUIPO.anio)].filter(Boolean);
  return (
    <footer className="foot small muted">
      <span>{parts.join(' · ')}</span>
      <span>
        Datos: {dataLabel} · Proyecto JSON v{SCHEMA_VERSION} · App {__APP_VERSION__}
      </span>
    </footer>
  );
}

/** Encabezado visible solo al imprimir: logo, curso, vista, origen de datos y fecha. */
export function PrintHeader({ title, scope, dataLabel, estado }: { title: string; scope: string; dataLabel: string; estado: string }) {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  const fecha = `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  return (
    <div className="print-head" aria-hidden="true">
      <span className="logo-frame print-logo">
        <img className="brand-logo" src="./brand/escudo-usm.jpg" alt="" />
      </span>
      <div>
        <strong>
          {EQUIPO.curso} · {title}
        </strong>
        <div>
          {EQUIPO.institucion} · {scope}
        </div>
        <div>
          Datos: {dataLabel} · Estado: {estado} · Impreso el {fecha}
        </div>
      </div>
    </div>
  );
}
