import type { CapacityRow, WorkOrder } from './attachments';
import { fmtTime } from './format';
import { parseIsoDateTime, parseTime, value } from './values';

export const WEEK_START = Date.UTC(2026, 0, 5);
export const WEEK_END = Date.UTC(2026, 0, 9);

export interface BacklogRow {
  especialidad: string;
  hhPendientes: number;
  hhListas: number;
  capacidadSemana: number | null;
  backlogTotal: number | null;
  backlogListo: number | null;
  reason?: string;
}

/** Backlog (semanas) = HH pendientes o listas / capacidad neta semanal de la MISMA especialidad. */
export function backlog(orders: WorkOrder[], capacity: CapacityRow[] | null): BacklogRow[] {
  const esps = [...new Set(orders.map((o) => o.especialidad))];
  const order = ['Mecánica', 'Eléctrica', 'Instrumentación'];
  esps.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99) || a.localeCompare(b, 'es'));
  return esps.map((esp) => {
    const os = orders.filter((o) => o.especialidad === esp);
    const hhPendientes = os.reduce((s, o) => s + (value(o.hh) ?? 0), 0);
    const hhListas = os.filter((o) => o.listo).reduce((s, o) => s + (value(o.hh) ?? 0), 0);
    if (!capacity) return { especialidad: esp, hhPendientes, hhListas, capacidadSemana: null, backlogTotal: null, backlogListo: null, reason: 'Falta CSV 05' };
    const cap = capacity.filter((c) => c.especialidad === esp && (value(c.fecha) ?? -1) >= WEEK_START && (value(c.fecha) ?? 0) <= WEEK_END);
    const capacidadSemana = cap.reduce((s, c) => s + (value(c.hh) ?? 0), 0);
    if (capacidadSemana <= 0) return { especialidad: esp, hhPendientes, hhListas, capacidadSemana, backlogTotal: null, backlogListo: null, reason: 'Capacidad semanal cero: no estimable' };
    return { especialidad: esp, hhPendientes, hhListas, capacidadSemana, backlogTotal: hhPendientes / capacidadSemana, backlogListo: hhListas / capacidadSemana };
  });
}

export type ScheduleStatus = 'Programada' | 'Diferida' | 'Retenida';

export interface ScheduleEntry {
  ot: string;
  status: ScheduleStatus;
  /** AAAA-MM-DD o '' */
  fecha: string;
  /** HH:mm o '' */
  inicio: string;
  fin: string;
  motivo: string;
  accion: string;
}

export type CheckState = 'Cumple' | 'No cumple' | 'No aplica';

export interface EntryCheck {
  ot: string;
  status: ScheduleStatus;
  checks: { name: string; state: CheckState; detail: string }[];
  hh: number | null;
  ok: boolean;
}

export interface DailyLoad {
  fecha: number;
  especialidad: string;
  hh: number;
  capacidad: number | null;
  ok: boolean;
  ots: string[];
}

export interface Concurrency {
  fecha: number;
  especialidad: string;
  desde: number;
  hasta: number;
  tecnicos: number;
  max: number | null;
  ots: string[];
}

export interface ScheduleCheck {
  entries: EntryCheck[];
  daily: DailyLoad[];
  conflicts: Concurrency[];
  programmed: number;
  hhTotal: number;
  deferred: number;
  retained: number;
  feasible: boolean;
}

function capFor(capacity: CapacityRow[], fecha: number, esp: string) {
  return capacity.find((c) => value(c.fecha) === fecha && c.especialidad === esp);
}

export function checkSchedule(orders: WorkOrder[], capacity: CapacityRow[], schedule: ScheduleEntry[]): ScheduleCheck {
  const byOt = new Map(orders.map((o) => [o.ot, o]));
  const entries: EntryCheck[] = [];
  const intervals: { ot: string; fecha: number; esp: string; a: number; b: number; tec: number }[] = [];

  for (const e of schedule) {
    const o = byOt.get(e.ot);
    if (!o) continue;
    const checks: EntryCheck['checks'] = [];
    let hh: number | null = null;
    if (e.status !== 'Programada') {
      checks.push({ name: 'Motivo registrado', state: e.motivo.trim() ? 'Cumple' : 'No cumple', detail: e.motivo.trim() ? e.motivo : 'Registrar motivo y acción pendiente.' });
      checks.push({ name: 'Acción pendiente', state: e.accion.trim() ? 'Cumple' : 'No cumple', detail: e.accion.trim() || 'Sin acción para levantar la restricción.' });
      entries.push({ ot: e.ot, status: e.status, checks, hh: null, ok: checks.every((c) => c.state !== 'No cumple') });
      continue;
    }
    const fecha = value(parseIsoDateTime(e.fecha));
    const a = value(parseTime(e.inicio));
    const b = value(parseTime(e.fin));
    const tec = value(o.tecnicos);
    const dur = value(o.duracion);
    const cap = fecha !== null ? capFor(capacity, fecha, o.especialidad) : undefined;
    checks.push({ name: 'Preparación', state: o.listo ? 'Cumple' : 'No cumple', detail: `Materiales ${o.materiales}, permisos ${o.permisos}, alcance ${o.alcanceListo}` });
    const fv = value(o.fechaVentana);
    checks.push({
      name: 'Fecha',
      state: fecha !== null && fecha >= WEEK_START && fecha <= WEEK_END && fecha === fv ? 'Cumple' : 'No cumple',
      detail: fecha === null ? 'Fecha ausente o inválida' : fecha !== fv ? 'No coincide con la fecha de ventana de la cartera' : 'Dentro de la semana y en la fecha de ventana',
    });
    const desde = value(o.desde);
    const hasta = value(o.hasta);
    checks.push({
      name: 'Ventana',
      state: a !== null && b !== null && desde !== null && hasta !== null && a >= desde && b <= hasta ? 'Cumple' : 'No cumple',
      detail: `Ventana ${fmtTime(desde)}–${fmtTime(hasta)}; asignado ${e.inicio || '—'}–${e.fin || '—'}`,
    });
    const lim = value(o.fechaLimite);
    checks.push({ name: 'Plazo', state: fecha !== null && lim !== null && fecha <= lim ? 'Cumple' : 'No cumple', detail: lim !== null ? 'Fecha límite registrada en cartera' : 'Sin fecha límite' });
    const td = cap ? value(cap.turnoDesde) : null;
    const th = cap ? value(cap.turnoHasta) : null;
    checks.push({
      name: 'Turno',
      state: a !== null && b !== null && td !== null && th !== null && a >= td && b <= th ? 'Cumple' : 'No cumple',
      detail: cap ? `Turno ${fmtTime(td)}–${fmtTime(th)}` : 'Sin capacidad registrada para esa fecha y especialidad',
    });
    const contMin = a !== null && b !== null ? b - a : null;
    checks.push({
      name: 'Duración continua',
      state: contMin !== null && dur !== null && contMin === dur * 60 ? 'Cumple' : 'No cumple',
      detail: `Requiere ${dur ?? '—'} h continuas; asignadas ${contMin !== null ? contMin / 60 : '—'} h`,
    });
    const hhCalc = tec !== null && dur !== null ? tec * dur : null;
    hh = tec !== null && contMin !== null ? (tec * contMin) / 60 : null;
    checks.push({
      name: 'HH = técnicos × duración',
      state: hhCalc !== null && hhCalc === value(o.hh) ? 'Cumple' : 'No cumple',
      detail: `${tec ?? '—'} × ${dur ?? '—'} h = ${hhCalc ?? '—'} HH; cartera ${value(o.hh) ?? '—'} HH`,
    });
    if (fecha !== null && a !== null && b !== null && tec !== null && b > a) intervals.push({ ot: e.ot, fecha, esp: o.especialidad, a, b, tec });
    entries.push({ ot: e.ot, status: e.status, checks, hh, ok: checks.every((c) => c.state === 'Cumple') });
  }

  // HH diarias por especialidad
  const dailyMap = new Map<string, DailyLoad>();
  for (const iv of intervals) {
    const k = `${iv.fecha}|${iv.esp}`;
    const d = dailyMap.get(k) ?? { fecha: iv.fecha, especialidad: iv.esp, hh: 0, capacidad: null, ok: true, ots: [] };
    d.hh += (iv.tec * (iv.b - iv.a)) / 60;
    d.ots.push(iv.ot);
    dailyMap.set(k, d);
  }
  const daily = [...dailyMap.values()].map((d) => {
    const cap = capFor(capacity, d.fecha, d.especialidad);
    const c = cap ? value(cap.hh) : null;
    return { ...d, capacidad: c, ok: c !== null && d.hh <= c };
  });
  daily.sort((x, y) => x.fecha - y.fecha || x.especialidad.localeCompare(y.especialidad, 'es'));

  // Dotación concurrente: barrido de intervalos [a, b) por fecha y especialidad
  const conflicts: Concurrency[] = [];
  const groups = new Map<string, typeof intervals>();
  for (const iv of intervals) groups.set(`${iv.fecha}|${iv.esp}`, [...(groups.get(`${iv.fecha}|${iv.esp}`) ?? []), iv]);
  groups.forEach((ivs) => {
    const { fecha, esp } = ivs[0];
    const cap = capFor(capacity, fecha, esp);
    const max = cap ? value(cap.maxTec) : null;
    const points = [...new Set(ivs.flatMap((iv) => [iv.a, iv.b]))].sort((x, y) => x - y);
    for (let i = 0; i < points.length - 1; i++) {
      const p = points[i];
      const q = points[i + 1];
      const active = ivs.filter((iv) => iv.a <= p && iv.b >= q);
      const tecnicos = active.reduce((s, iv) => s + iv.tec, 0);
      if (max === null || tecnicos > max) {
        const prev = conflicts[conflicts.length - 1];
        const ots = active.map((x) => x.ot);
        if (prev && prev.fecha === fecha && prev.especialidad === esp && prev.hasta === p && prev.tecnicos === tecnicos && prev.ots.join() === ots.join()) prev.hasta = q;
        else conflicts.push({ fecha, especialidad: esp, desde: p, hasta: q, tecnicos, max, ots });
      }
    }
  });

  const prog = entries.filter((e) => e.status === 'Programada');
  return {
    entries,
    daily,
    conflicts,
    programmed: prog.length,
    hhTotal: prog.reduce((s, e) => s + (e.hh ?? 0), 0),
    deferred: entries.filter((e) => e.status === 'Diferida').length,
    retained: entries.filter((e) => e.status === 'Retenida').length,
    feasible: entries.every((e) => e.ok) && daily.every((d) => d.ok) && conflicts.length === 0,
  };
}
