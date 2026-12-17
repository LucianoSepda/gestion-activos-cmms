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
        marker: {
          color: rows.map((r) => (r.isOthers ? plotTheme().others : plotTheme().bar)),
          pattern: { shape: rows.map((r) => (r.isOthers ? '/' : '')), fgcolor: plotTheme().surface, size: 8, solidity: 0.25 },
        },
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
  // Etiquetas solo para los modos principales (los 5 de mayor detención total y el destacado); el resto, en el tooltip.
  const top = new Set([...pts].sort((a, b) => b.downtime - a.downtime || a.modo.localeCompare(b.modo)).slice(0, 5).map((p) => p.modo));
  if (highlight) top.add(highlight);
  const labeled = pts.filter((p) => top.has(p.modo)).sort((a, b) => a.avisos - b.avisos || a.meanDowntime! - b.meanDowntime!);
  // Desplazamientos (px): el destacado siempre arriba; cerca del borde derecho, hacia la izquierda; arriba y abajo alternados.
  const span = lg(Math.max(...xs, 1) * 1.5) - lg(Math.min(...xs, 1) / 1.5) || 1;
  let alt = 0;
  const offset = (p: (typeof pts)[number]) => {
    // Destacado: arriba, salvo que esté en el tercio superior (la etiqueta taparía la leyenda); entonces abajo.
    if (p.modo === highlight) {
      const ys = pts.map((q) => q.meanDowntime!).filter((v) => v > 0);
      const yspan = lg(Math.max(...ys, 1) * 1.5) - lg(Math.min(...ys, 1) / 1.5) || 1;
      const alto = (lg(p.meanDowntime!) - lg(Math.min(...ys, 1) / 1.5)) / yspan > 0.66;
      return [-60, alto ? 56 : -56];
    }
    const right = (lg(p.avisos) - lg(Math.min(...xs, 1) / 1.5)) / span > 0.7;
    const LEVELS = [-44, 50, -84, 90, -124, 130];
    const ay = LEVELS[alt % LEVELS.length];
    alt++;
    return [right ? -80 : 40, ay];
  };
  const offs = labeled.map(offset);
  const pointLabels = labeled.map((p, k) => ({
    x: lg(p.avisos),
    y: lg(p.meanDowntime!),
    text: p.modo === highlight ? `<b>${short(p.modo, 24)}</b>` : short(p.modo, 24),
    showarrow: true,
    arrowhead: 0,
    arrowwidth: 1,
    arrowcolor: plotTheme().muted,
    ax: offs[k][0],
    ay: offs[k][1],
    font: { size: 11, color: plotTheme().text },
    bgcolor: 'rgba(255,255,255,0.85)',
    borderpad: 2,
  }));
  const data: unknown[] = [
    {
      type: 'scatter',
      mode: 'markers',
      name: 'Modos',
      x: xs,
      y: ys,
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
  const ann = (x: number, y: number, text: string, xanchor: string, yanchor: string) => ({ x: lg(x), y: lg(y), text: `<b>${text}</b>`, showarrow: false, xanchor, yanchor, font: { size: 12, color: plotTheme().muted } });
  const T = plotTheme();
  const cx = jk.cutN ?? xmax;
  const cy = jk.cutD ?? ymax;
  // Las formas usan valores en unidades de datos (las anotaciones, en cambio, log10).
  const rect = (x0: number, x1: number, y0: number, y1: number, fill: string) => ({ type: 'rect', xref: 'x', yref: 'y', x0, x1, y0, y1, fillcolor: fill, opacity: 0.55, line: { width: 0 }, layer: 'below' });
  const shapes =
    jk.cutN !== null && jk.cutD !== null
      ? [rect(cx, xmax, cy, ymax, T.quad.ambos), rect(xmin, cx, cy, ymax, T.quad.agudo), rect(cx, xmax, ymin, cy, T.quad.cronico), rect(xmin, cx, ymin, cy, T.quad.bajo)]
      : [];
  return {
    data,
    layout: baseLayout({
      margin: { l: 72, r: 24, t: 16, b: 56 },
      xaxis: axis({ type: 'log', dtick: 'D2', range: [lg(xmin), lg(xmax)], title: { text: 'Frecuencia: avisos por modo (avisos, escala log)', font: { size: 13 } } }),
      yaxis: axis({ type: 'log', dtick: 'D2', range: [lg(ymin), lg(ymax)], title: { text: 'Detención media (h/aviso, escala log)', font: { size: 13 } } }),
      shapes,
      annotations: [...pointLabels, ann(xmax, ymax, 'Agudo y crónico', 'right', 'top'), ann(xmin, ymax, 'Agudo', 'left', 'top'), ann(xmax, ymin, 'Crónico', 'right', 'bottom'), ann(xmin, ymin, 'Controlado · bajo ambos cortes', 'left', 'bottom')],
    }),
  };
}

/**
 * Cascada anual: L0 → −(L0 − L1) → +Ctrat → L1 + Ctrat, y el beneficio neto L0 − L1 − Ctrat.
 * Barras flotantes con `base` (la distribución básica de Plotly no incluye el trazo waterfall).
 */
export function waterfallFigure(L0: number, L1: number, ctrat: number): Figure {
  const T = plotTheme();
  const red = L0 - L1;
  const after = L1 + ctrat;
  const ben = L0 - after;
  const M = (n: number) => `${fmtNum(n / 1e6, 2)} M`;
  const steps = [
    { x: 'L0 · pérdida base', base: 0, y: L0, color: T.bar, txt: M(L0), h: `Pérdida anual sin tratamiento: ${fmtNum(L0, 0)} CLP/año` },
    { x: 'Reducción L0 − L1', base: L1, y: red, color: T.others, txt: `−${M(red)}`, h: `Reducción de pérdida por el tratamiento: ${fmtNum(red, 0)} CLP/año` },
    { x: 'Tratamiento Ctrat', base: L1, y: ctrat, color: T.line, txt: `+${M(ctrat)}`, h: `Costo anual del tratamiento: ${fmtNum(ctrat, 0)} CLP/año` },
    { x: 'L1 + Ctrat', base: 0, y: after, color: T.bar, txt: M(after), h: `Pérdida con tratamiento más su costo: ${fmtNum(after, 0)} CLP/año` },
    { x: 'Beneficio neto', base: Math.min(0, ben), y: Math.abs(ben), color: T.highlight, txt: `${ben < 0 ? '−' : ''}${M(Math.abs(ben))}`, h: `Beneficio neto = L0 − L1 − Ctrat = ${fmtNum(ben, 2)} CLP/año (estimación)` },
  ];
  return {
    data: [
      {
        type: 'bar',
        name: 'CLP/año',
        x: steps.map((st) => st.x),
        y: steps.map((st) => st.y),
        base: steps.map((st) => st.base),
        text: steps.map((st) => st.txt),
        textposition: 'outside',
        cliponaxis: false,
        marker: { color: steps.map((st) => st.color), line: { color: T.line, width: steps.map((_, i) => (i === 4 ? 1.5 : 0)) } },
        hovertemplate: steps.map((st) => `${st.h}<extra></extra>`),
      },
    ],
    layout: baseLayout({
      showlegend: false,
      margin: { l: 88, r: 16, t: 24, b: 56 },
      xaxis: axis({ type: 'category' }),
      yaxis: axis({ title: { text: 'Pérdida o beneficio (CLP/año, estimación)', font: { size: 13 } }, zeroline: true, zerolinecolor: T.border }),
      bargap: 0.35,
    }),
  };
}
