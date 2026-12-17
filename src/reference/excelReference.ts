// VALORES DE REFERENCIA del libro referencia_trabajo_final_Gestion_Activos.xlsx
// (hojas Validacion_IA, Prueba_Lote, Indicadores, Malos_Actores, Malos_Bombas,
// Programa y Economia) y de la guía del curso.
// USO EXCLUSIVO: pruebas automáticas y vista «Validación». Ningún indicador,
// gráfico ni recomendación de la aplicación toma estos valores.

export type RefValue = number | string;

export interface RefItem {
  id: string;
  prueba: string;
  unidad: string;
  filtro: string;
  version: 'Base' | 'Base + lote 07';
  excel: RefValue;
  /** 0 = igualdad exacta */
  tolerancia: number;
  hoja: string;
}

const T = 0.000001;

export const REFERENCE: RefItem[] = [
  { id: 'filas', prueba: 'Filas recibidas', unidad: 'filas', filtro: 'CSV 00', version: 'Base', excel: 1587, tolerancia: 0, hoja: 'Prueba_Lote!B5' },
  { id: 'dup', prueba: 'Duplicados exactos', unidad: 'filas', filtro: '25 campos normalizados', version: 'Base', excel: 0, tolerancia: 0, hoja: 'Prueba_Lote!B7' },
  { id: 'inv', prueba: 'Exclusiones cronológicas', unidad: 'filas', filtro: 'Fin anterior al inicio', version: 'Base', excel: 106, tolerancia: 0, hoja: 'Control_Datos!B9' },
  { id: 'tratadas', prueba: 'Filas tratadas', unidad: 'filas', filtro: 'Sin duplicado ni cronología invertida', version: 'Base', excel: 1481, tolerancia: 0, hoja: 'Validacion_IA!D5' },
  { id: 'avisos', prueba: 'Avisos cerrados de cohorte', unidad: 'avisos', filtro: 'Correctivos no planificados 2025, planta', version: 'Base', excel: 327, tolerancia: 0, hoja: 'Validacion_IA!D6' },
  { id: 'det', prueba: 'Detención de cohorte', unidad: 'h', filtro: 'Misma cohorte', version: 'Base', excel: 2580.5, tolerancia: T, hoja: 'Validacion_IA!D7' },
  { id: 'costo', prueba: 'Costo directo de cohorte', unidad: 'CLP', filtro: 'Misma cohorte', version: 'Base', excel: 511950484, tolerancia: 0, hoja: 'Validacion_IA!D8' },
  { id: 'modos', prueba: 'Modos de la cohorte', unidad: 'modos', filtro: 'Misma cohorte', version: 'Base', excel: 42, tolerancia: 0, hoja: 'Malos_Actores!D5' },
  { id: 'pend', prueba: 'Avisos pendientes al corte', unidad: 'avisos', filtro: 'Candidatos sin cierre', version: 'Base', excel: 55, tolerancia: 0, hoja: 'Prueba_Lote!B11' },
  { id: 'cutN', prueba: 'Corte N/Q planta', unidad: 'avisos/modo', filtro: 'Todas las familias', version: 'Base', excel: 327 / 42, tolerancia: T, hoja: 'Validacion_IA!D12' },
  { id: 'cutD', prueba: 'Corte D/N planta', unidad: 'h/aviso', filtro: 'Todas las familias', version: 'Base', excel: 2580.5 / 327, tolerancia: T, hoja: 'Validacion_IA!D13' },
  { id: 'liderF', prueba: 'Líder Pareto frecuencia', unidad: 'modo', filtro: 'Planta', version: 'Base', excel: 'Temperatura rodamiento alta', tolerancia: 0, hoja: 'Validacion_IA!D14' },
  { id: 'liderD', prueba: 'Líder Pareto detención', unidad: 'modo', filtro: 'Planta', version: 'Base', excel: 'Vibración alta', tolerancia: 0, hoja: 'Validacion_IA!D15' },
  { id: 'liderC', prueba: 'Líder Pareto costo', unidad: 'modo', filtro: 'Planta', version: 'Base', excel: 'Temperatura rodamiento alta', tolerancia: 0, hoja: 'Validacion_IA!D16' },
  { id: 'bN', prueba: 'Bombas: avisos', unidad: 'avisos', filtro: 'Familia Bomba centrífuga', version: 'Base', excel: 134, tolerancia: 0, hoja: 'Malos_Bombas!C5' },
  { id: 'bQ', prueba: 'Bombas: modos', unidad: 'modos', filtro: 'Familia Bomba centrífuga', version: 'Base', excel: 5, tolerancia: 0, hoja: 'Malos_Bombas!D5' },
  { id: 'bD', prueba: 'Bombas: detención', unidad: 'h', filtro: 'Familia Bomba centrífuga', version: 'Base', excel: 947.4, tolerancia: T, hoja: 'Malos_Bombas!E5' },
  { id: 'bcutN', prueba: 'Bombas: corte N/Q', unidad: 'avisos/modo', filtro: 'Familia Bomba centrífuga', version: 'Base', excel: 26.8, tolerancia: T, hoja: 'Malos_Bombas!A5' },
  { id: 'bcutD', prueba: 'Bombas: corte D/N', unidad: 'h/aviso', filtro: 'Familia Bomba centrífuga', version: 'Base', excel: 947.4 / 134, tolerancia: T, hoja: 'Malos_Bombas!B5' },
  { id: 'pEv', prueba: 'U-600-P-009: eventos confirmados', unidad: 'eventos', filtro: 'CSV 03, ocurrencia 2025', version: 'Base', excel: 13, tolerancia: 0, hoja: 'Indicadores!E5' },
  { id: 'pEvCav', prueba: 'U-600-P-009: eventos de cavitación', unidad: 'eventos', filtro: 'CSV 03, ocurrencia 2025', version: 'Base', excel: 6, tolerancia: 0, hoja: 'Criticidad_FMECA!J5' },
  { id: 'pAvCav', prueba: 'U-600-P-009: avisos cerrados de cavitación', unidad: 'avisos', filtro: 'Cohorte, equipo y modo', version: 'Base', excel: 5, tolerancia: 0, hoja: 'Economia!G5' },
  { id: 'pMarcha', prueba: 'U-600-P-009: horas de marcha', unidad: 'h', filtro: 'CSV 02, 2025', version: 'Base', excel: 5505.5, tolerancia: T, hoja: 'Indicadores!C5' },
  { id: 'pMtbf', prueba: 'U-600-P-009: MTBF', unidad: 'h', filtro: 'CSV 02 y 03', version: 'Base', excel: 423.5, tolerancia: T, hoja: 'Indicadores!G5' },
  { id: 'pTasa', prueba: 'U-600-P-009: tasa de fallas', unidad: 'fallas/1.000 h', filtro: 'CSV 02 y 03', version: 'Base', excel: 2.3612750885, tolerancia: T, hoja: 'Validacion_IA!D9' },
  { id: 'pDisp', prueba: 'U-600-P-009: disponibilidad', unidad: 'fracción', filtro: 'CSV 02, 2025', version: 'Base', excel: 0.9690924658, tolerancia: T, hoja: 'Validacion_IA!D10' },
  { id: 'pRiesgo', prueba: 'U-600-P-009 cavitación: riesgo', unidad: 'puntos', filtro: 'CSV 01 y 03', version: 'Base', excel: 20, tolerancia: 0, hoja: 'Criticidad_FMECA!H5' },
  { id: 'pClase', prueba: 'U-600-P-009 cavitación: clase', unidad: 'clase', filtro: 'CSV 01 y 03', version: 'Base', excel: 'Crítico', tolerancia: 0, hoja: 'Criticidad_FMECA!K5' },
  { id: 'capM', prueba: 'Capacidad semanal mecánica', unidad: 'HH', filtro: 'CSV 05', version: 'Base', excel: 60, tolerancia: 0, hoja: 'Programa!D5' },
  { id: 'pendM', prueba: 'HH pendientes mecánica', unidad: 'HH', filtro: 'CSV 04', version: 'Base', excel: 44, tolerancia: 0, hoja: 'Programa!B5' },
  { id: 'listM', prueba: 'HH listas mecánica', unidad: 'HH', filtro: 'CSV 04', version: 'Base', excel: 26, tolerancia: 0, hoja: 'Programa!C5' },
  { id: 'capE', prueba: 'Capacidad semanal eléctrica', unidad: 'HH', filtro: 'CSV 05', version: 'Base', excel: 30, tolerancia: 0, hoja: 'Programa!D6' },
  { id: 'pendE', prueba: 'HH pendientes eléctrica', unidad: 'HH', filtro: 'CSV 04', version: 'Base', excel: 7, tolerancia: 0, hoja: 'Programa!B6' },
  { id: 'listE', prueba: 'HH listas eléctrica', unidad: 'HH', filtro: 'CSV 04', version: 'Base', excel: 7, tolerancia: 0, hoja: 'Programa!C6' },
  { id: 'capI', prueba: 'Capacidad semanal instrumentación', unidad: 'HH', filtro: 'CSV 05', version: 'Base', excel: 30, tolerancia: 0, hoja: 'Programa!D7' },
  { id: 'pendI', prueba: 'HH pendientes instrumentación', unidad: 'HH', filtro: 'CSV 04', version: 'Base', excel: 11, tolerancia: 0, hoja: 'Programa!B7' },
  { id: 'listI', prueba: 'HH listas instrumentación', unidad: 'HH', filtro: 'CSV 04', version: 'Base', excel: 7, tolerancia: 0, hoja: 'Programa!C7' },
  { id: 'blM', prueba: 'Backlog listo mecánica', unidad: 'semanas', filtro: 'Semana 05–09/01/2026', version: 'Base', excel: 26 / 60, tolerancia: T, hoja: 'Validacion_IA!D11' },
  { id: 'progN', prueba: 'OT programadas', unidad: 'OT', filtro: 'Programa propuesto', version: 'Base', excel: 4, tolerancia: 0, hoja: 'Tablero!I11' },
  { id: 'progOts', prueba: 'OT programadas (claves)', unidad: 'OT', filtro: 'Programa propuesto', version: 'Base', excel: 'TF-01, TF-05, TF-07, TF-10', tolerancia: 0, hoja: 'Programa!A11:A20' },
  { id: 'progHH', prueba: 'HH comprometidas', unidad: 'HH', filtro: 'Programa propuesto', version: 'Base', excel: 25, tolerancia: 0, hoja: 'Tablero!I12' },
  { id: 'dif', prueba: 'OT diferidas', unidad: 'OT', filtro: 'Programa propuesto', version: 'Base', excel: 3, tolerancia: 0, hoja: 'Tablero!I14' },
  { id: 'ret', prueba: 'OT retenidas', unidad: 'OT', filtro: 'Programa propuesto', version: 'Base', excel: 3, tolerancia: 0, hoja: 'Tablero!I13' },
  { id: 'H0', prueba: 'Cavitación piloto: H0', unidad: 'h/año', filtro: 'Cohorte U-600-P-009 | Cavitación', version: 'Base', excel: 43.1, tolerancia: T, hoja: 'Economia!B7' },
  { id: 'C0', prueba: 'Cavitación piloto: C0', unidad: 'CLP/año', filtro: 'Cohorte U-600-P-009 | Cavitación', version: 'Base', excel: 5629807, tolerancia: 0, hoja: 'Economia!B8' },
  { id: 'H1', prueba: 'Cavitación piloto: H1', unidad: 'h/año', filtro: 'Supuestos CSV 06', version: 'Base', excel: 25.6445, tolerancia: T, hoja: 'Economia!B16' },
  { id: 'benef', prueba: 'Cavitación piloto: beneficio neto', unidad: 'CLP/año', filtro: 'Supuestos CSV 06', version: 'Base', excel: 2221466.1, tolerancia: T, hoja: 'Economia!B19' },
  { id: 'rcm1', prueba: 'Ruta RCM M-01 (salida)', unidad: 'texto', filtro: 'M-01, contexto S00', version: 'Base', excel: 'Sin tarea proactiva programada (acción por defecto). Evaluar cambio de operación o diseño.', tolerancia: 0, hoja: 'Validacion_IA!D17' },
  { id: 'rcm2', prueba: 'Ruta RCM M-02 (salida)', unidad: 'texto', filtro: 'M-02, hipótesis S00–S03', version: 'Base', excel: 'Tarea a condición provisional, sujeta a validar señal, límite y margen de respuesta.', tolerancia: 0, hoja: 'Validacion_IA!D18' },
  // Base + lote 07
  { id: 'filas', prueba: 'Filas recibidas', unidad: 'filas', filtro: 'CSV 00 + 07', version: 'Base + lote 07', excel: 1591, tolerancia: 0, hoja: 'Prueba_Lote!C5' },
  { id: 'dup', prueba: 'Duplicados exactos', unidad: 'filas', filtro: '25 campos normalizados', version: 'Base + lote 07', excel: 1, tolerancia: 0, hoja: 'Prueba_Lote!C7' },
  { id: 'inv', prueba: 'Exclusiones cronológicas', unidad: 'filas', filtro: 'Fin anterior al inicio', version: 'Base + lote 07', excel: 106, tolerancia: 0, hoja: 'Guía P08' },
  { id: 'tratadas', prueba: 'Filas tratadas', unidad: 'filas', filtro: 'Sin duplicado ni cronología invertida', version: 'Base + lote 07', excel: 1484, tolerancia: 0, hoja: 'Prueba_Lote!C6' },
  { id: 'avisos', prueba: 'Avisos cerrados de cohorte', unidad: 'avisos', filtro: 'Correctivos no planificados 2025, planta', version: 'Base + lote 07', excel: 328, tolerancia: 0, hoja: 'Prueba_Lote!C8' },
  { id: 'det', prueba: 'Detención de cohorte', unidad: 'h', filtro: 'Misma cohorte', version: 'Base + lote 07', excel: 2586.5, tolerancia: T, hoja: 'Prueba_Lote!C9' },
  { id: 'costo', prueba: 'Costo directo de cohorte', unidad: 'CLP', filtro: 'Misma cohorte', version: 'Base + lote 07', excel: 513150484, tolerancia: 0, hoja: 'Prueba_Lote!C10' },
  { id: 'modos', prueba: 'Modos de la cohorte', unidad: 'modos', filtro: 'Misma cohorte', version: 'Base + lote 07', excel: 42, tolerancia: 0, hoja: 'Prueba_Lote!B65' },
  { id: 'pend', prueba: 'Avisos pendientes al corte', unidad: 'avisos', filtro: 'Candidatos sin cierre', version: 'Base + lote 07', excel: 56, tolerancia: 0, hoja: 'Prueba_Lote!C11' },
  { id: 'prevCost', prueba: 'Costo preventivo elegible', unidad: 'CLP', filtro: 'Preventivo, creado y cerrado 2025', version: 'Base + lote 07', excel: 279451193, tolerancia: 0, hoja: 'Prueba_Lote!C12' },
  { id: 'pTasa', prueba: 'U-600-P-009: tasa de fallas', unidad: 'fallas/1.000 h', filtro: 'CSV 02 y 03 (sin cambio)', version: 'Base + lote 07', excel: 2.3612750885, tolerancia: T, hoja: 'Prueba_Lote!C13' },
  { id: 'pDisp', prueba: 'U-600-P-009: disponibilidad', unidad: 'fracción', filtro: 'CSV 02 (sin cambio)', version: 'Base + lote 07', excel: 0.9690924658, tolerancia: T, hoja: 'Prueba_Lote!C14' },
];
