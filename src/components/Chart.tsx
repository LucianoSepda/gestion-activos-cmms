import { useEffect, useRef, useState } from 'react';

// Plotly se carga bajo demanda para que la primera pantalla aparezca rápido.
type PlotlyLib = {
  react: (el: HTMLElement, data: unknown[], layout: unknown, config: unknown) => Promise<unknown>;
  purge: (el: HTMLElement) => void;
  Plots: { resize: (el: HTMLElement) => void };
};
let lib: Promise<PlotlyLib> | null = null;
const loadPlotly = () => (lib ??= import('plotly.js-basic-dist-min').then((m) => (m.default ?? m) as PlotlyLib));

export { baseLayout } from './plotTheme';

export interface Figure {
  data: unknown[];
  layout: Record<string, unknown>;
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
        const present = document.documentElement.dataset.presentacion === '1';
        const base = (fig.layout.font as { size?: number } | undefined)?.size ?? 13;
        const bump = (ax: unknown) => (ax && typeof ax === 'object' ? { ...(ax as object), tickfont: { ...((ax as { tickfont?: object }).tickfont ?? {}), size: 15 } } : ax);
        const L = fig.layout as Record<string, unknown>;
        const layout = present
          ? { ...L, font: { ...(L.font as object), size: base + 3 }, xaxis: bump(L.xaxis), yaxis: bump(L.yaxis), yaxis2: bump(L.yaxis2), legend: { ...(L.legend as object), font: { size: 16 } } }
          : fig.layout;
        return P.react(ref.current, fig.data, { ...layout, height: present ? Math.round(height * 1.25) : height, autosize: true }, { displaylogo: false, responsive: true, modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'] }).then(() => {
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
  // Al imprimir, ajustar el gráfico al ancho del papel; al volver, al de la pantalla.
  useEffect(() => {
    const mq = window.matchMedia('print');
    const fit = () => ref.current && loadPlotly().then((P) => ref.current && P.Plots.resize(ref.current)).catch(() => undefined);
    mq.addEventListener('change', fit);
    window.addEventListener('beforeprint', fit);
    window.addEventListener('afterprint', fit);
    return () => {
      mq.removeEventListener('change', fit);
      window.removeEventListener('beforeprint', fit);
      window.removeEventListener('afterprint', fit);
    };
  }, []);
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
