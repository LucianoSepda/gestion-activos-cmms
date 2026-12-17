import { ExternalLink, Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { ROUTES, type Route } from '../context';
import type { SourceId } from '../../core/sources';
import { EQUIPO, integrantesVisibles } from '../../config/equipo';
import { SECTION_ICON, sectionStatus } from './sections';

const LOGO = './brand/escudo-usm.jpg';

export function Sidebar({
  route,
  present,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onToggleMobile,
  onNavigate,
}: {
  route: Route;
  present: Set<SourceId> | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onNavigate: () => void;
}) {
  const team = integrantesVisibles();
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Navegación principal">
      <div className="brand">
        <span className="logo-frame">
          <img className="brand-logo" src={LOGO} alt="Escudo de la Universidad Técnica Federico Santa María" width={1080} height={1080} />
        </span>
        <div className="brand-text">
          <strong>Gestión de Activos</strong>
          <span>ACT010-B · Trabajo del grupo</span>
        </div>
      </div>
      <button className="btn menu-btn" type="button" aria-expanded={mobileOpen} aria-controls="nav" onClick={onToggleMobile}>
        {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
        Menú
      </button>
      <nav aria-label="Vistas" className="nav-wrap">
        <ul id="nav" className={`nav ${mobileOpen ? 'open' : ''}`}>
          {ROUTES.map((r, i) => {
            const Icon = SECTION_ICON[r.id];
            const st = sectionStatus(r.id, present);
            return (
              <li key={r.id}>
                <a href={`#/${r.id}`} aria-current={route === r.id ? 'page' : undefined} onClick={onNavigate} title={collapsed ? `${i + 1}. ${r.label} · ${st.text}` : st.text}>
                  <span className="idx" aria-hidden="true">
                    {i + 1}
                  </span>
                  <Icon className="nav-icon" size={18} aria-hidden="true" />
                  <span className="nav-label">{r.label}</span>
                  <span className={`dot ${st.ok ? 'dot-ok' : 'dot-warn'}`} aria-hidden="true" />
                  <span className="sr-only">. {st.text}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <button className="btn collapse-btn" type="button" onClick={onToggleCollapsed} aria-pressed={collapsed} aria-label={collapsed ? 'Expandir barra lateral' : 'Plegar barra lateral'}>
        {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
        <span className="nav-label">Plegar</span>
      </button>
      <div className="side-foot">
        <div className="legend small">
          <span className="dot dot-ok" aria-hidden="true" /> fuentes completas · <span className="dot dot-warn" aria-hidden="true" /> falta una fuente
        </div>
        <div className="small">
          <strong>Equipo:</strong>
          {team.length ? (
            <ul className="plain team" aria-label="Integrantes del equipo">
              {team.map((p) => (
                <li key={p.nombre}>{p.nombre}</li>
              ))}
            </ul>
          ) : (
            <div className="muted">Integrantes por completar</div>
          )}
        </div>
        <div className="small muted">
          Versión {__APP_VERSION__} ·{' '}
          {EQUIPO.repositorio ? (
            <a href={EQUIPO.repositorio} target="_blank" rel="noreferrer">
              Repositorio <ExternalLink size={12} aria-hidden="true" />
            </a>
          ) : (
            'repositorio pendiente'
          )}
        </div>
      </div>
    </aside>
  );
}
