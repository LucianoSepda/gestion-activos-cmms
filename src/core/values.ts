// Normalización de texto, números y fechas sin depender de la zona horaria.
// Las fechas se representan como milisegundos "ingenuos" (calculados con Date.UTC
// a partir de los componentes leídos), de modo que 01-01-2026 00:00 no cambia de día.

export type Parsed<T> =
  | { status: 'ok'; value: T }
  | { status: 'absent' }
  | { status: 'invalid'; raw: string };

export const ok = <T>(value: T): Parsed<T> => ({ status: 'ok', value });
export const ABSENT: Parsed<never> = { status: 'absent' };

/** Quita solo el apóstrofe inicial usado como prefijo de texto y normaliza espacios. */
export function normalizeText(raw: string | undefined | null): string {
  if (raw === undefined || raw === null) return '';
  let s = String(raw).normalize('NFC');
  s = s.replace(/^\s+/, '');
  if (s.startsWith("'")) s = s.slice(1);
  return s.replace(/\s+/g, ' ').trim();
}

/** Clave auxiliar documentada: sin tildes, minúsculas, espacios normalizados. Solo para relacionar encabezados. */
export function auxKey(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '_')
    .trim();
}

const NUM_RE = /^[-+]?\d+(\.\d+)?$/;

/** Número con punto decimal. Vacío = ausente; texto no numérico = inválido; "0" = cero válido. */
export function parseNumber(normalized: string): Parsed<number> {
  if (normalized === '') return ABSENT;
  if (!NUM_RE.test(normalized)) return { status: 'invalid', raw: normalized };
  return ok(Number(normalized));
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function build(y: number, mo: number, d: number, h: number, mi: number): Parsed<number> | null {
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo) || h > 23 || mi > 59) return null;
  return ok(Date.UTC(y, mo - 1, d, h, mi));
}

/** Historial: DD-MM-AAAA HH:mm (acepta también DD-MM-AAAA sin hora). */
export function parseDmyDateTime(normalized: string): Parsed<number> {
  if (normalized === '') return ABSENT;
  const m = /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}))?$/.exec(normalized);
  if (!m) return { status: 'invalid', raw: normalized };
  const r = build(+m[3], +m[2], +m[1], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  return r ?? { status: 'invalid', raw: normalized };
}

/** Adjuntos: AAAA-MM-DD, AAAA-MM-DD HH:mm, AAAA-MM-DDTHH:mm[:ss]. */
export function parseIsoDateTime(normalized: string): Parsed<number> {
  if (normalized === '') return ABSENT;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/.exec(normalized);
  if (!m) return { status: 'invalid', raw: normalized };
  const r = build(+m[1], +m[2], +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
  return r ?? { status: 'invalid', raw: normalized };
}

/** Mes AAAA-MM → clave de texto validada. */
export function parseMonth(normalized: string): Parsed<string> {
  if (normalized === '') return ABSENT;
  const m = /^(\d{4})-(\d{2})$/.exec(normalized);
  if (!m || +m[2] < 1 || +m[2] > 12) return { status: 'invalid', raw: normalized };
  return ok(normalized);
}

/** Hora HH:mm → minutos desde medianoche. */
export function parseTime(normalized: string): Parsed<number> {
  if (normalized === '') return ABSENT;
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(normalized);
  if (!m || +m[1] > 24 || +m[2] > 59) return { status: 'invalid', raw: normalized };
  return ok(+m[1] * 60 + +m[2]);
}

export const dateUtc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);

export function value<T>(p: Parsed<T>): T | null {
  return p.status === 'ok' ? p.value : null;
}

export function eqText(a: string, b: string): boolean {
  return a.toLocaleLowerCase('es') === b.toLocaleLowerCase('es');
}

/** Orden por punto de código (igual al orden alfabético usado en el libro de referencia). */
export function codePointCompare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
