import { describe, expect, it } from 'vitest';
import { parseCsv } from '../src/core/csv';
import { assessQuality, typeHistory, BUSINESS_FIELDS } from '../src/core/history';
import { normalizeText, parseDmyDateTime, parseIsoDateTime, parseNumber, parseMonth } from '../src/core/values';
import { fmtNum, fmtDate, fmtDateTime } from '../src/core/format';
import { csvOf } from './helpers';

function row(over: Partial<Record<string, string>> = {}): string[] {
  const base: Record<string, string> = {
    OT: "'1", Aviso: "'9", 'Fecha_creación': "'05-03-2025 10:00", Fecha_inicio: "'05-03-2025 11:00", Fecha_fin: "'05-03-2025 15:00",
    Equipo: "'U-1", Unidad: "'U", 'Área': "'A1", Tipo_equipo: "'Bomba centrífuga", Criticidad: "'A", Puesto_trabajo: "'R",
    Tipo_mantenimiento: "'Correctivo", Planificado: "'No", Prioridad: "'Alta", Modo_falla: "'Cavitación", Causa: '', 'Síntoma': '',
    'Descripción': "'Texto con apóstrofe interno d'Alembert", Estado: "'CERRADA", Downtime_h: "'2.5", Horas_mano_obra: "'3",
    Costo_repuestos_CLP: "'0", Costo_externo_CLP: "'0", Costo_total_CLP: "'1000", 'Duración_OT_h': "'4",
  };
  return BUSINESS_FIELDS.map((f) => (f in over ? over[f]! : base[f]));
}
const hist = (rows: string[][], bom = false) => (bom ? '﻿' : '') + csvOf(BUSINESS_FIELDS, rows);

describe('P01 · lectura y normalización', () => {
  it('tolera BOM y respeta comillas con comas', () => {
    const t = parseCsv(hist([row({ 'Descripción': "'Uno, dos y tres" })], true), '00_Descarga_CMMS.csv');
    expect(t.hadBom).toBe(true);
    expect(t.headers[0]).toBe('OT');
    expect(t.rows[0].values['Descripción']).toBe("'Uno, dos y tres");
  });
  it('quita solo el apóstrofe inicial y conserva los internos', () => {
    expect(normalizeText("'4500462")).toBe('4500462');
    expect(normalizeText("'d'Alembert  y   otros ")).toBe("d'Alembert y otros");
    expect(normalizeText("''doble")).toBe("'doble");
  });
  it('mantiene OT, Aviso y Equipo como texto (ceros a la izquierda)', () => {
    const { records } = typeHistory(parseCsv(hist([row({ OT: "'0045", Aviso: "'007", Equipo: "'0-1" })]), '00_Descarga_CMMS.csv'));
    expect(records[0].ot).toBe('0045');
    expect(records[0].aviso).toBe('007');
    expect(records[0].equipo).toBe('0-1');
  });
  it('fechas DD-MM-AAAA HH:mm sin desplazamiento de zona horaria', () => {
    const p = parseDmyDateTime('31-12-2025 23:59');
    expect(p.status).toBe('ok');
    expect(fmtDateTime((p as { value: number }).value)).toBe('31/12/2025 23:59');
    const q = parseDmyDateTime('01-01-2026 00:00');
    expect(fmtDate((q as { value: number }).value)).toBe('01/01/2026');
    expect(parseDmyDateTime('31-02-2025 10:00').status).toBe('invalid');
    expect(parseIsoDateTime('2025-06-22 07:30').status).toBe('ok');
    expect(parseIsoDateTime('2025-06-22T07:30:00').status).toBe('ok');
    expect(parseMonth('2025-13').status).toBe('invalid');
  });
  it('distingue ausencia, dato inválido y cero', () => {
    expect(parseNumber('')).toEqual({ status: 'absent' });
    expect(parseNumber('abc').status).toBe('invalid');
    expect(parseNumber('0')).toEqual({ status: 'ok', value: 0 });
    expect(parseNumber('1.5')).toEqual({ status: 'ok', value: 1.5 });
  });
  it('formato es-CL: coma decimal y punto de miles', () => {
    expect(fmtNum(2580.5, 1)).toBe('2.580,5');
    expect(fmtNum(511950484)).toBe('511.950.484');
    expect(fmtNum(1587)).toBe('1.587');
    expect(fmtNum(-2400000)).toBe('−2.400.000');
  });
});

describe('P01 · calidad', () => {
  it('duplicado exacto con los 25 campos, sin metadatos de archivo y fila', () => {
    const t = parseCsv(hist([row(), row({ OT: "'2", Aviso: "'8" }), row()]), '00_Descarga_CMMS.csv');
    const q = assessQuality(typeHistory(t).records);
    expect(q.received).toBe(3);
    expect(q.duplicates).toBe(1);
    expect(q.treated.length).toBe(2);
    expect(q.exclusions[0].rec.row).toBe(3);
  });
  it('duplicado exacto aunque difieran espacios o el apóstrofe de prefijo', () => {
    const t = parseCsv(hist([row(), row({ Equipo: 'U-1 ', Unidad: 'U' })]), '00_Descarga_CMMS.csv');
    expect(assessQuality(typeHistory(t).records).duplicates).toBe(1);
  });
  it('OT repetida con contenido distinto queda observada, no eliminada', () => {
    const t = parseCsv(hist([row(), row({ Downtime_h: "'3" })]), '00_Descarga_CMMS.csv');
    const q = assessQuality(typeHistory(t).records);
    expect(q.duplicates).toBe(0);
    expect(q.treated.length).toBe(2);
    expect(q.observations.some((o) => o.type === 'OT repetida con contenido distinto')).toBe(true);
  });
  it('excluye fin anterior al inicio y conserva fechas iguales y sin fin', () => {
    const t = parseCsv(
      hist([
        row({ OT: "'1", Fecha_fin: "'05-03-2025 10:30" }),
        row({ OT: "'2", Fecha_fin: "'05-03-2025 11:00" }),
        row({ OT: "'3", Fecha_fin: '' }),
      ]),
      '00_Descarga_CMMS.csv',
    );
    const q = assessQuality(typeHistory(t).records);
    expect(q.inverted).toBe(1);
    expect(q.exclusions[0].reason).toBe('Fin anterior al inicio');
    expect(q.treated.map((r) => r.ot)).toEqual(['2', '3']);
    expect(q.counts['Inicio y fin iguales']).toBe(1);
    expect(q.counts['Sin fecha de fin']).toBe(1);
  });
  it('marca detención > duración y conserva las horas registradas', () => {
    const t = parseCsv(hist([row({ Downtime_h: "'9", 'Duración_OT_h': "'4" })]), '00_Descarga_CMMS.csv');
    const q = assessQuality(typeHistory(t).records);
    expect(q.counts['Detención mayor que duración de OT']).toBe(1);
    expect(q.treated[0].downtime).toEqual({ status: 'ok', value: 9 });
  });
  it('vacíos se informan como ausentes, no como cero', () => {
    const t = parseCsv(hist([row({ Downtime_h: '', Costo_total_CLP: "'x" })]), '00_Descarga_CMMS.csv');
    const q = assessQuality(typeHistory(t).records);
    expect(q.treated[0].downtime.status).toBe('absent');
    expect(q.counts['Número inválido']).toBe(1);
  });
});
