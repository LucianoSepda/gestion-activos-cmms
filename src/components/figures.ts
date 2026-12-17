import type { JackKnife, ParetoRow, Criterion } from '../core/badActors';
import type { TrendPoint } from '../core/cohort';
import { fmtMonthKey, fmtNum } from '../core/format';
import type { Figure } from './Chart';
import { axis, baseLayout, plotTheme } from './plotTheme';

const UNIT: Record<Criterion, string> = { frecuencia: 'Avisos', detencion: 'Detención (h)', costo: 'Costo directo (CLP)' };

function short(s: string, n = 22) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

export function paretoFigure(rows: ParetoRow[], c: Criterion): Figure {
  const dec = c === 'detencion' ? 1 : 0;
  return {
    data: [
      {
        type: 'bar',
        name: UNIT[c],
        x: rows.map((r) => short(r.modo)),
        y: rows.map((r) => r.value),
        customdata: rows.map((r) => r.modo),
        marker: { color: rows.map((r) => (r.isOthers ? plotTheme().others : plotTheme().bar)) },
        hovertemplate: rows.map((r) => `<b>${r.modo}</b><br>${UNIT[c]}: ${fmtNum(r.value, dec)}<br>Proporción: ${fmtNum(r.share * 100, 1)} %<extra></extra>`),
      },
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Acumulado (%)',
        x: rows.map((r) => short(r.modo)),
        y: rows.map((r) => r.cumulative * 100),
        customdata: rows.map((r) => r.modo),
        yaxis: 'y2',
        line: { color: plotTheme().line, width: 2.5 },
        marker: { color: plotTheme().line, size: 6 },
        hovertemplate: rows.map((r) => `<b>${r.modo}</b><br>Acumulado: ${fmtNum(r.cumulative * 100, 1)} %<extra></extra>`),
      },
    ],
    layout: baseLayout({
      xaxis: axis({ tickangle: -35, automargin: true, type: 'category' }),
      yaxis: axis({ title: { text: UNIT[c], font: { size: 13 } }, rangemode: 'tozero' }),
      yaxis2: axis({ overlaying: 'y', side: 'right', range: [0, 100], ticksuffix: ' %', title: { text: 'Acumulado', font: { size: 13 } }, showgrid: false }),
      bargap: 0.3,
    }),
  };
}

export function trendFigure(points: TrendPoint[]): Figure {
  const x = points.map((p) => fmtMonthKey(p.month).split(' ')[0]);
  return {
    data: [
      { type: 'bar', name: 'Avisos cerrados', x, y: points.map((p) => p.avisos), marker: { color: plotTheme().bar }, hovertemplate: '%{x}: %{y} avisos<extra></extra>' },
      {
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Detención (h)',
        x,
        y: points.map((p) => p.downtime),
        yaxis: 'y2',
        line: { color: plotTheme().line, width: 2.5 },
        marker: { color: plotTheme().line, size: 6 },
        hovertemplate: points.map((p) => `${fmtMonthKey(p.month)}: ${fmtNum(p.downtime, 1)} h<extra></extra>`),
      },
    ],
    layout: baseLayout({
      margin: { l: 56, r: 64, t: 16, b: 48 },
      xaxis: axis({ type: 'category' }),
      yaxis: axis({ title: { text: 'Avisos', font: { size: 13 } }, rangemode: 'tozero' }),
      yaxis2: axis({ overlaying: 'y', side: 'right', title: { text: 'Detención (h)', font: { size: 13 } }, rangemode: 'tozero', showgrid: false }),
    }),
  };
}

export function jackKnifeFigure(jk: JackKnife, highlight?: string): Figure {
  const pts = jk.points.filter((p) => p.representable);
  const xs = pts.map((p) => p.avisos);
  const ys = pts.map((p) => p.meanDowntime!);
  const xmin = Math.min(...xs, jk.cutN ?? 1) / 1.5;
  const xmax = Math.max(...xs, jk.cutN ?? 1) * 1.5;
  const ymin = Math.min(...ys, jk.cutD ?? 1) / 1.5;
  const ymax = Math.max(...ys, jk.cutD ?? 1) * 1.5;
  const lg = (v: number) => Math.log10(Math.max(v, 1e-9));
  const label = (p: (typeof pts)[number]) => (p.quadrant !== 'Bajo ambos cortes' || p.modo === highlight ? short(p.modo, 20) : '');
  const data: unknown[] = [
    {
      type: 'scatter',
      mode: 'markers+text',
      name: 'Modos',
      x: xs,
      y: ys,
      text: pts.map(label),
      textposition: 'top center',
      textfont: { size: 11, color: plotTheme().muted },
      customdata: pts.map((p) => p.modo),
      marker: {
        color: pts.map((p) => (p.modo === highlight ? plotTheme().highlight : plotTheme().bar)),
        size: pts.map((p) => (p.modo === highlight ? 15 : 10)),
        line: { color: pts.map((p) => (p.modo === highlight ? plotTheme().line : plotTheme().surface)), width: pts.map((p) => (p.modo === highlight ? 2 : 1)) },
      },
      hovertemplate: pts.map(
        (p) => `<b>${p.modo}</b><br>Avisos: ${p.avisos}<br>Detención media: ${fmtNum(p.meanDowntime!, 2)} h/aviso<br>Detención total: ${fmtNum(p.downtime, 1)} h<br>${p.quadrant}<extra></extra>`,
      ),
    },
  ];
  if (jk.cutN !== null) data.push({ type: 'scatter', mode: 'lines', name: `N/Q = ${fmtNum(jk.cutN, 2)} avisos/modo`, x: [jk.cutN, jk.cutN], y: [ymin, ymax], line: { color: plotTheme().line, dash: 'dash', width: 1.5 }, hoverinfo: 'skip' });
  if (jk.cutD !== null) data.push({ type: 'scatter', mode: 'lines', name: `D/N = ${fmtNum(jk.cutD, 2)} h/aviso`, x: [xmin, xmax], y: [jk.cutD, jk.cutD], line: { color: plotTheme().line, dash: 'dot', width: 1.5 }, hoverinfo: 'skip' });
  const ann = (x: number, y: number, text: string, xanchor: string, yanchor: string) => ({ x: lg(x), y: lg(y), text, showarrow: false, xanchor, yanchor, font: { size: 12, color: plotTheme().muted } });
  return {
    data,
    layout: baseLayout({
      margin: { l: 72, r: 24, t: 16, b: 56 },
      xaxis: axis({ type: 'log', range: [lg(xmin), lg(xmax)], title: { text: 'Avisos por modo (escala log)', font: { size: 13 } } }),
      yaxis: axis({ type: 'log', range: [lg(ymin), lg(ymax)], title: { text: 'Detención media (h/aviso, escala log)', font: { size: 13 } } }),
      annotations: [ann(xmax, ymax, 'Agudo y crónico', 'right', 'top'), ann(xmin, ymax, 'Agudo', 'left', 'top'), ann(xmax, ymin, 'Crónico', 'right', 'bottom'), ann(xmin, ymin, 'Bajo ambos cortes', 'left', 'bottom')],
    }),
  };
}

export function lossFigure(L0: number, L1: number, ctrat: number): Figure {
  return {
    data: [
      { type: 'bar', name: 'Pérdida anual', x: ['L0 · sin tratamiento', 'L1 · con tratamiento', 'L1 + Ctrat'], y: [L0, L1, L1 + ctrat], marker: { color: [plotTheme().bar, plotTheme().bar, plotTheme().line] }, hovertemplate: '%{x}: %{y:,.0f} CLP/año<extra></extra>' },
    ],
    layout: baseLayout({ showlegend: false, margin: { l: 96, r: 16, t: 16, b: 48 }, xaxis: axis({ type: 'category' }), yaxis: axis({ title: { text: 'CLP/año (estimación)', font: { size: 13 } }, rangemode: 'tozero' }) }),
  };
}
