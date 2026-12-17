// Presentación es-CL: coma decimal, punto de miles, fechas DD/MM/AAAA.
// Se aplica solo al mostrar; los cálculos conservan precisión completa.

export function fmtNum(n: number | null | undefined, decimals = 0, trimZeros = false): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const neg = n < 0;
  let s = Math.abs(n).toFixed(decimals);
  let [int, dec] = s.split('.');
  if (trimZeros && dec) {
    dec = dec.replace(/0+$/, '');
  }
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  s = dec ? `${int},${dec}` : int;
  if (neg && /[1-9]/.test(s)) s = '−' + s;
  return s;
}

export const fmtInt = (n: number | null | undefined) => fmtNum(n, 0);
export const fmtH = (n: number | null | undefined, d = 1) => (n === null || n === undefined ? '—' : `${fmtNum(n, d)} h`);
export const fmtClp = (n: number | null | undefined, d = 0) => (n === null || n === undefined ? '—' : `${fmtNum(n, d)} CLP`);
export const fmtPct = (f: number | null | undefined, d = 1) => (f === null || f === undefined ? '—' : `${fmtNum(f * 100, d)} %`);

/** Valor sin redondeo visible para trazabilidad (hasta 10 decimales, sin ceros finales). */
export const fmtExact = (n: number | null | undefined) => fmtNum(n, 10, true);

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function fmtDate(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '—';
  const d = new Date(ms);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

export function fmtDateTime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '—';
  const d = new Date(ms);
  return `${fmtDate(ms)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function fmtTime(min: number | null | undefined): string {
  if (min === null || min === undefined) return '—';
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export function fmtMonthKey(key: string): string {
  const [y, m] = key.split('-');
  return `${MESES[+m - 1]} ${y}`;
}
