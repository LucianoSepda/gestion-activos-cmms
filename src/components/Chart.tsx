import { useEffect, useRef, useState } from 'react';

// Plotly se carga bajo demanda para que la primera pantalla aparezca rápido.
type PlotlyLib = {
  react: (el: HTMLElement, data: unknown[], layout: unknown, config: unknown) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
};
let lib: Promise<PlotlyLib> | null = null;
const loadPlotly = () => (lib ??= import('plotly.js-basic-dist-min').then((m) => (m.default ?? m) as PlotlyLib));

export const COLORS = { bar: '#537FA5', line: '#164954', others: '#A9BFD3', text: '#203347', muted: '#506276', grid: '#E7ECF0' };

export interface Figure {
  data: unknown[];
  layout: Record<string, unknown>;
}

export function baseLayout(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    font: { family: 'Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif', size: 13, color: COLORS.text },
    separators: ',.',
    paper_bgcolor: '#FFFFFF',
    plot_bgcolor: '#FFFFFF',
    margin: { l: 64, r: 64, t: 16, b: 96 },
    hoverlabel: { bgcolor: '#FFFFFF', bordercolor: '#DFE6EB', font: { color: COLORS.text } },
    showlegend: true,
    legend: { orientation: 'h', x: 0, y: 1.08, font: { size: 13 } },
    ...extra,
  };
}

export function Chart({ fig, label, height = 360, onPointClick }: { fig: Figure; label: string; height?: number; onPointClick?: (customdata: unknown) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    loadPlotly()
      .then((P) => {
        if (!alive || !ref.current) return;
        return P.react(ref.current, fig.data, { ...fig.layout, height, autosize: true }, { displaylogo: false, responsive: true, modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'] }).then(() => {
          if (!alive) return;
          setReady(true);
          const el = ref.current as unknown as { on?: (ev: string, cb: (e: { points: { customdata: unknown }[] }) => void) => void; removeAllListeners?: (ev: string) => void };
          el.removeAllListeners?.('plotly_click');
          if (onPointClick) el.on?.('plotly_click', (e) => e.points[0] && onPointClick(e.points[0].customdata));
        });
      })
      .catch((e) => alive && setErr(String(e)));
    return () => {
      alive = false;
    };
  }, [fig, height, onPointClick]);
  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el) loadPlotly().then((P) => P.purge(el)).catch(() => undefined);
    };
  }, []);
  return (
    <div role="img" aria-label={label}>
      {err && <div className="chart-fallback">No se pudo dibujar el gráfico. La tabla contiene los mismos datos.</div>}
      {!ready && !err && <div className="sr-only">Cargando gráfico…</div>}
      <div ref={ref} className="chart" style={{ minHeight: height }} />
    </div>
  );
}
