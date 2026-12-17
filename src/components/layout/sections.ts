import { BookOpen, CalendarDays, ChartColumn, Coins, Database, Gauge, LayoutDashboard, ListChecks, ShieldAlert, type LucideIcon } from 'lucide-react';
import type { Route } from '../context';
import { SOURCE_BY_ID, type SourceId } from '../../core/sources';

/** Fuentes que necesita cada sección para mostrar todos sus cálculos. */
export const SECTION_SOURCES: Record<Route, SourceId[]> = {
  resumen: ['00', '01', '03', '04', '05', '06'],
  datos: ['00', '01', '02', '03', '04', '05', '06', '07'],
  indicadores: ['00', '01', '02', '03'],
  'malos-actores': ['00'],
  criticidad: ['01', '03'],
  planificacion: ['04', '05'],
  economia: ['00', '01', '02', '03', '06'],
  validacion: ['00', '01', '02', '03', '04', '05', '06', '07'],
  guia: [],
};

export const SECTION_ICON: Record<Route, LucideIcon> = {
  resumen: LayoutDashboard,
  datos: Database,
  indicadores: Gauge,
  'malos-actores': ChartColumn,
  criticidad: ShieldAlert,
  planificacion: CalendarDays,
  economia: Coins,
  validacion: ListChecks,
  guia: BookOpen,
};

export interface SectionStatus {
  ok: boolean;
  missing: SourceId[];
  text: string;
}

export function sectionStatus(route: Route, present: Set<SourceId> | null): SectionStatus {
  if (!present) return { ok: false, missing: SECTION_SOURCES[route], text: 'Sin fuentes cargadas' };
  const missing = SECTION_SOURCES[route].filter((id) => !present.has(id));
  return {
    ok: missing.length === 0,
    missing,
    text: missing.length === 0 ? 'Fuentes completas' : `Falta ${missing.map((id) => `CSV ${id} (${SOURCE_BY_ID[id].label.toLowerCase()})`).join(', ')}`,
  };
}
