import { useEffect } from 'react';
import { CalendarRange, FileCheck, Upload, X } from 'lucide-react';
import { Badge, type Tone } from '../ui';
import { EQUIPO } from '../../config/equipo';
import { SCHEMA_VERSION } from '../../core/project';

/** Barra de contexto fija: período, estado del historial, origen de datos y carga. */
export function ContextBar({ loteApplied, dataLabel, preview, ready, onLoad, children }: { loteApplied: boolean; dataLabel: string; preview: boolean; ready: boolean; onLoad: () => void; children?: React.ReactNode }) {
  return (
    <div className="contextbar" role="region" aria-label="Contexto de los datos">
      <div className="context-row">
        <Badge tone="neutral" icon={CalendarRange}>Período 01/01/2025 – 31/12/2025</Badge>
        <Badge variant={loteApplied ? 'base-lote' : 'base'} title="Estado del historial" />
        {ready && (preview ? <Badge variant="vista-previa" /> : <Badge tone="ok" icon={FileCheck}>{dataLabel}</Badge>)}
        <span className="spacer" />
        <button className="btn" type="button" onClick={onLoad}>
          <Upload size={16} aria-hidden="true" />
          Cargar datos
        </button>
      </div>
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
