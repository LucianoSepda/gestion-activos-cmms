// Tema común de Plotly. Lee los colores y la fuente desde src/styles/tokens.css
// para que gráficos e interfaz usen la misma paleta. Los valores de respaldo
// replican los tokens y solo se usan si no hay DOM (por ejemplo, en pruebas).

const FALLBACK = {
  text: '#203347',
  muted: '#506276',
  border: '#DFE6EB',
  surface: '#FFFFFF',
  series: ['#2F79AD', '#0B3A5B', '#F0A818', '#7A8FA3'],
  others: '#A9C3D8',
  grid: '#E7ECF0',
  font: "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
};

function token(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export interface PlotTheme {
  text: string;
  muted: string;
  border: string;
  surface: string;
  /** Orden de series: 1 barras, 2 línea/cortes, 3 realce, 4 apoyo. */
  series: string[];
  bar: string;
  line: string;
  highlight: string;
  others: string;
  grid: string;
  font: string;
  /** Fondos de cuadrantes del Jack Knife (mismos pasteles de la escala de riesgo). */
  quad: { ambos: string; cronico: string; agudo: string; bajo: string };
}

let cached: PlotTheme | null = null;

export function plotTheme(): PlotTheme {
  if (cached) return cached;
  const series = [
    token('--chart-1', FALLBACK.series[0]),
    token('--chart-2', FALLBACK.series[1]),
    token('--chart-3', FALLBACK.series[2]),
    token('--chart-4', FALLBACK.series[3]),
  ];
  const t: PlotTheme = {
    text: token('--color-text', FALLBACK.text),
    muted: token('--color-text-muted', FALLBACK.muted),
    border: token('--color-border', FALLBACK.border),
    surface: token('--color-surface', FALLBACK.surface),
    series,
    bar: series[0],
    line: series[1],
    highlight: series[2],
    others: token('--chart-muted', FALLBACK.others),
    grid: token('--chart-grid', FALLBACK.grid),
    font: token('--font-sans', FALLBACK.font),
    quad: {
      ambos: token('--risk-critico', '#F6DADB'),
      cronico: token('--risk-alto', '#FAEACF'),
      agudo: token('--risk-medio', '#DCEAF8'),
      bajo: token('--risk-bajo', '#D9EEE4'),
    },
  };
  if (typeof document !== 'undefined') cached = t;
  return t;
}

/** Ejes con grilla suave y línea de borde del sistema. */
export function axis(extra: Record<string, unknown> = {}): Record<string, unknown> {
  const t = plotTheme();
  return { gridcolor: t.grid, zerolinecolor: t.grid, linecolor: t.border, tickfont: { size: 12, color: t.muted }, title: { font: { size: 13, color: t.text } }, ...extra };
}

/**
 * Diseño base: fuente del sistema, leyenda arriba, márgenes comunes y formato
 * numérico es-CL (separators ',.' = coma decimal, punto de miles).
 */
export function baseLayout(extra: Record<string, unknown> = {}): Record<string, unknown> {
  const t = plotTheme();
  return {
    font: { family: t.font, size: 13, color: t.text },
    separators: ',.',
    colorway: t.series,
    paper_bgcolor: t.surface,
    plot_bgcolor: t.surface,
    margin: { l: 64, r: 64, t: 16, b: 96 },
    hoverlabel: { bgcolor: t.surface, bordercolor: t.border, font: { family: t.font, color: t.text } },
    showlegend: true,
    legend: { orientation: 'h', x: 0, y: 1.08, font: { size: 13, color: t.text } },
    ...extra,
  };
}
