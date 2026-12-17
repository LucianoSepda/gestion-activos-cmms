// DECISIONES PROPUESTAS Y SUPUESTOS del caso docente (libro de referencia, hojas
// Criticidad_FMECA, Decision_RCM, OT_Detalle y Programa). No son datos de fuente:
// se muestran rotuladas, son editables en una copia y solo aplican al activo indicado.
import type { ScheduleEntry } from './planning';

export const CASE_ID = 'ACT010-B · caso docente U-600-P-009';
export const PILOT = { equipo: 'U-600-P-009', modo: 'Cavitación', ot: 'TF-01', fmecaId: 'M-01' } as const;

export type ValidationState = 'Validado' | 'Pendiente de validación' | 'Provisional' | 'Hipótesis';

export interface FmecaCard {
  id: string;
  equipo: string;
  funcion: string;
  estandar: string;
  fallaFuncional: string;
  modo: string;
  efecto: string;
  consecuencia: string;
  controles: string;
  evidencia: string;
  incertidumbre: string;
}

export const FMECA_DEFAULT: FmecaCard[] = [
  {
    id: 'M-01',
    equipo: 'U-600-P-009',
    funcion: '',
    estandar: '',
    fallaFuncional: 'No mantener el caudal o la presión de lavado requeridos.',
    modo: 'Cavitación',
    efecto:
      'La perturbación en succión puede reducir el caudal de recirculación y deteriorar superficies. El maestro describe pérdida de capacidad de lavado en punta. Ruido y vibración son indicios por comprobar en la inspección.',
    consecuencia: 'Operacional, bajo contexto S00. La evidencia del efecto no acredita un intervalo P-F.',
    controles: 'Redundancia parcial según maestro. No se acredita una vigilancia eficaz de precursores en los datos recibidos.',
    evidencia:
      'Hallazgo observado: eventos confirmados de cavitación del equipo en 2025 (CSV 03) y avisos cerrados del mismo equipo y modo (CSV 00). Contexto del escenario en CSV 01.',
    incertidumbre: 'Hipótesis causal por comprobar: restricción de succión o condición operativa fuera de diseño. S00 declara el contexto de consecuencias.',
  },
  {
    id: 'M-02',
    equipo: 'U-600-P-009',
    funcion: '',
    estandar: '',
    fallaFuncional: 'Pérdida parcial o total de capacidad de impulsión por indisponibilidad del conjunto rotativo.',
    modo: 'Temperatura rodamiento alta',
    efecto:
      'El historial confirma eventos del modo en el activo. Se plantea degradación del apoyo y eventual detención como escenario técnico.',
    consecuencia: 'Operacional, bajo contexto S00. Se propone estudiar una señal de deterioro con margen para actuar.',
    controles: 'Redundancia parcial del maestro. No se acredita sensor, alarma ni límite específico de fabricante en los adjuntos.',
    evidencia: 'Hallazgo observado: avisos del piloto por este modo y eventos en fallas confirmadas.',
    incertidumbre: 'Hipótesis: lubricación o desalineación (no demostradas). Detectabilidad y P-F son supuestos S01–S03 que requieren medición.',
  },
];

export interface RcmRoute {
  id: string;
  hseo: string;
  consecuencia: string;
  fallaMultiple: string;
  steps: { q: string; answer: string; justification: string }[];
  salida: string;
  factibilidad: string;
  justificacion: string;
  datoPendiente: string;
  politica: string;
  tarea: string;
  intervalo: string;
  baseIntervalo: string;
  responsable: string;
  recursos: string;
  aceptacion: string;
  escalamiento: string;
  estado: ValidationState;
  estadoDetalle: string;
  ot: string | null;
  otNota: string;
  seguimiento: string;
}

export const RCM_ROUTES: RcmRoute[] = [
  {
    id: 'M-01',
    hseo: 'H = Sí; S = No; E = No; O = Sí, bajo S00.',
    consecuencia: 'Operacional (O)',
    fallaMultiple: 'No aplica a esta función evidente.',
    steps: [
      { q: 'O1 · ¿Es técnicamente factible y merece la pena una tarea a condición?', answer: 'No', justification: 'Sin P-F acreditado: el historial no muestra un precursor con margen de respuesta.' },
      { q: 'O2 · ¿Es factible y merece la pena un reacondicionamiento cíclico?', answer: 'No', justification: 'Sin relación con la edad acreditada en los datos.' },
      { q: 'O3 · ¿Es factible y merece la pena una sustitución cíclica?', answer: 'No', justification: 'Sin intervalo sustentado.' },
    ],
    salida: 'Sin tarea proactiva programada (acción por defecto). Evaluar cambio de operación o diseño.',
    factibilidad: 'El historial de cavitación no acredita precursor con margen de respuesta ni envejecimiento. TF-01 permite diagnosticar succión y comprobar la hipótesis.',
    justificacion: 'Se acepta la acción por defecto operacional y se propone evaluación de cambios en succión/régimen. No se presenta una inspección diagnóstica como prevención periódica ya validada.',
    datoPendiente: 'Registrar presión de succión, condiciones de caudal y operación, curva de bomba y datos del sistema. Ingeniería define el cambio y reevalúa la tarea.',
    politica: 'Sin tarea proactiva programada. Evaluar cambio de operación o diseño.',
    tarea: 'TF-01: inspeccionar succión y restricciones, medir condiciones y emitir diagnóstico. Someter corrección de régimen a ingeniería.',
    intervalo: 'Ventana del 05/01/2026 y ante repetición del evento. Sin periodicidad preventiva acreditada.',
    baseIntervalo: 'Fecha de la cartera para la inspección. La acción de ingeniería se define con el diagnóstico.',
    responsable: 'Supervisor mecánico y especialista de procesos.',
    recursos: '2 técnicos mecánicos durante 4 h = 8 HH. Instrumentos de presión y caudal y coordinación con operación.',
    aceptacion: 'Registro completo de condiciones, contraste con 85 m³/h a 4,0–4,5 bar y reporte de restricciones. No se cierra una causa sin evidencia.',
    escalamiento: 'Confirmar permisos y condiciones de intervención. Ingeniería revisa límites y aprobación del cambio.',
    estado: 'Pendiente de validación',
    estadoDetalle: 'Diagnóstico programable. Tratamiento y eficacia pendientes de evidencia.',
    ot: 'TF-01',
    otNota: 'OT de la cartera (CSV 04), lista y programada en el programa simulado.',
    seguimiento: 'Efecto: recurrencia de cavitación por 1.000 h de marcha.',
  },
  {
    id: 'M-02',
    hseo: 'H = Sí; S = No; E = No; O = Sí, bajo S00.',
    consecuencia: 'Operacional (O)',
    fallaMultiple: 'No aplica a esta función evidente.',
    steps: [
      {
        q: 'O1 · ¿Es técnicamente factible y merece la pena una tarea a condición?',
        answer: 'Sí, provisional',
        justification: 'Solo bajo los supuestos S01–S03 (P-F 48 h, respuesta 8 h, intervalo piloto 8 h). La salida definitiva requiere validar detectabilidad y P-F.',
      },
    ],
    salida: 'Tarea a condición provisional, sujeta a validar señal, límite y margen de respuesta.',
    factibilidad: 'Coherente solo con S01–S03. Validar señal y margen en planta.',
    justificacion: 'Propuesta docente de medición de temperatura y vibración para actuar antes de la pérdida funcional. No se acredita su eficacia con el CMMS.',
    datoPendiente: 'Medir tendencia, obtener límites de fabricante y confirmar P-F. Hasta validación, la periodicidad se identifica como piloto provisional.',
    politica: 'Tarea a condición propuesta, sujeta a validación técnica.',
    tarea: 'Levantar temperatura y vibración del apoyo en condición comparable y revisar lubricación. Validar señal y límite antes de convertir el piloto en rutina.',
    intervalo: 'Cada 8 h durante el piloto; ante alarma o desvío. Provisional (S03).',
    baseIntervalo: 'S01–S03. Confirmar P-F, margen de respuesta y límites de fabricante.',
    responsable: 'Especialista en condición e instrumentación.',
    recursos: 'Primer levantamiento propuesto: 1 técnico × 1 h = 1 HH. No añadido a la cartera comprometida.',
    aceptacion: 'Serie con equipo, punto, carga, hora, valor e instrumento. El límite de aceptación se obtiene del fabricante y de ingeniería.',
    escalamiento: 'Solicitar ventana y aprobación del piloto. Si no se valida P-F, volver a O1 y completar la rama.',
    estado: 'Provisional',
    estadoDetalle: 'Requiere datos antes de comprometer una rutina.',
    ot: null,
    otNota: 'Sin OT en la cartera 04 para este modo. No se generan órdenes ni registros a partir de la propuesta.',
    seguimiento: 'Serie de temperatura y vibración del piloto; sin mediciones registradas.',
  },
];

export interface Assumption {
  id: string;
  nombre: string;
  valor: string;
  unidad: string;
  alcance: string;
  estado: ValidationState;
}

export const ASSUMPTIONS_S: Assumption[] = [
  {
    id: 'S00',
    nombre: 'Contexto de consecuencia',
    valor: 'Operacional',
    unidad: 'Hipótesis de caso',
    alcance:
      'Para estos dos modos se supone circuito contenido y personal fuera de exposición durante operación normal. No se deduce ausencia de lesión de una severidad 2. Revisar con operación y seguridad; si cambia, reclasificar la ruta.',
    estado: 'Pendiente de validación',
  },
  { id: 'S01', nombre: 'P-F de temperatura', valor: '48', unidad: 'h, supuesto didáctico', alcance: 'No medido en los adjuntos. Estimar con tendencia y diagnóstico antes de validar la tarea.', estado: 'Pendiente de validación' },
  { id: 'S02', nombre: 'Margen de respuesta', valor: '8', unidad: 'h, supuesto didáctico', alcance: 'Tiempo propuesto para organizar la acción tras detectar deterioro. Confirmar en planta.', estado: 'Pendiente de validación' },
  { id: 'S03', nombre: 'Intervalo piloto', valor: '8', unidad: 'h, supuesto didáctico', alcance: 'Intervalo inicial del estudio, no periodicidad ya demostrada. Debe caber junto con la respuesta en el P-F supuesto.', estado: 'Pendiente de validación' },
];

export const RCM_TREE_STATUS =
  'Diagrama_RCM_II.pdf no está disponible en el proyecto. Se muestran las dos rutas documentadas en Decision_RCM como referencia docente; la validación del árbol general queda pendiente. No se implementan ramas, umbrales ni intervalos P-F adicionales.';

export const OT_TF01_DETAIL: { campo: string; desarrollo: string; fuente: string }[] = [
  { campo: 'Identificación', desarrollo: 'TF-01. Activo U-600-P-009. Modo M-01.', fuente: 'Cartera TF-01 y FMECA M-01.' },
  { campo: 'Objetivo', desarrollo: 'Comprobar condiciones de succión y operación asociadas a cavitación y emitir evaluación de la corrección necesaria.', fuente: 'No equivale a demostrar una causa raíz antes de la inspección.' },
  { campo: 'Alcance', desarrollo: 'Revisar restricciones accesibles del régimen de succión, registrar presión y caudal y contrastar con condiciones de operación.', fuente: 'Hipótesis causal: succión restringida o condición operativa fuera de diseño.' },
  { campo: 'Preparación y permisos', desarrollo: 'Coordinar con operación la condición de la prueba. Confirmar permiso y condiciones de aislamiento de acuerdo con el alcance aprobado.', fuente: 'La cartera registra materiales, permisos y alcance listos. Se revalidan antes de ejecutar.' },
  { campo: 'Personas y competencias', desarrollo: '2 técnicos de mecánica. Supervisor mecánico verifica coordinación y calidad del registro.', fuente: 'Competencias: instrumentos de proceso, seguridad y diagnóstico de bombas.' },
  { campo: 'Tiempo y HH', desarrollo: '4 h continuas y 8 HH.', fuente: 'Coincide con la cartera del caso.' },
  { campo: 'Recursos y materiales', desarrollo: 'Instrumentos de presión y caudal disponibles y aptos, documentación del equipo, hoja de registro y herramientas del alcance aprobado.', fuente: 'No se presupuesta un repuesto o límite de fabricante inexistente.' },
  { campo: 'Ventana', desarrollo: '05/01/2026 de 08:00 a 12:00.', fuente: 'Caso simulado.' },
  { campo: 'Secuencia 1', desarrollo: 'Confirmar permiso, identificación, coordinación y condiciones de la medición; registrar la condición de operación.', fuente: 'Supervisor y operación.' },
  { campo: 'Secuencia 2', desarrollo: 'Inspeccionar y medir según alcance autorizado. Evitar modificar condiciones sin aprobación del responsable de operación.', fuente: 'Técnicos de mecánica.' },
  { campo: 'Secuencia 3', desarrollo: 'Contrastar el registro con 85 m³/h a 4,0–4,5 bar y documentar restricciones o datos pendientes.', fuente: 'Estándar del maestro. Curva y límites de succión se obtienen de ingeniería.' },
  { campo: 'Secuencia 4', desarrollo: 'Emitir diagnóstico, propuesta y responsable de ingeniería; coordinar devolución del equipo y el registro de cierre.', fuente: 'No se acredita la eficacia de un cambio hasta comprobarlo.' },
  { campo: 'Responsable', desarrollo: 'Supervisor mecánico; especialista de procesos para el diagnóstico.', fuente: 'Decision_RCM, plan de tareas M-01.' },
  { campo: 'Aceptación', desarrollo: 'Registros completos, identificados y revisados; desviaciones explicadas; recomendación de ingeniería y datos pendientes asignados.', fuente: 'Una discrepancia respecto del estándar genera seguimiento; no se oculta en el cierre.' },
  { campo: 'Verificación posterior', desarrollo: 'Recurrencia de cavitación por 1.000 h de marcha y seguimiento de la acción aprobada.', fuente: 'Ficha de seguimiento «Efecto».' },
];

export const SCHEDULE_DEFAULT: ScheduleEntry[] = [
  { ot: 'TF-01', status: 'Programada', fecha: '2026-01-05', inicio: '08:00', fin: '12:00', motivo: 'Piloto con riesgo operacional crítico. Inspección diagnóstica vinculada con M-01. Ventana exclusiva 08:00–12:00.', accion: '' },
  { ot: 'TF-02', status: 'Diferida', fecha: '', inicio: '', fin: '', motivo: 'Compite con TF-01 en la única ventana de mecánica del lunes (2 técnicos simultáneos).', accion: 'Solicitar nueva ventana antes del plazo (09/01/2026) y gestionar el riesgo mientras se resuelve.' },
  { ot: 'TF-03', status: 'Retenida', fecha: '', inicio: '', fin: '', motivo: 'Faltan materiales.', accion: 'Abastecimiento confirma kit y operación revalida la ventana.' },
  { ot: 'TF-04', status: 'Diferida', fecha: '', inicio: '', fin: '', motivo: 'Compite con TF-05 en instrumentación el martes; se prioriza el vencimiento de TF-05 ese día.', accion: 'Solicitar ventana alternativa y revisar el riesgo de espera.' },
  { ot: 'TF-05', status: 'Programada', fecha: '2026-01-06', inicio: '08:00', fin: '12:00', motivo: 'Plazo 06/01/2026 y ventana 08:00–12:00. Revisión de señal y alarmas.', accion: '' },
  { ot: 'TF-06', status: 'Retenida', fecha: '', inicio: '', fin: '', motivo: 'Permiso no listo. Escenario con seguridad 5.', accion: 'Escalar con operación, ingeniería y prevención. Revisar controles de exposición antes de confirmar ejecución.' },
  { ot: 'TF-07', status: 'Programada', fecha: '2026-01-07', inicio: '08:00', fin: '11:00', motivo: 'Trabajo listo, ventana 08:00–12:00. Se asignan 08:00–11:00.', accion: '' },
  { ot: 'TF-08', status: 'Diferida', fecha: '', inicio: '', fin: '', motivo: 'Cuatro horas continuas no caben junto con TF-07 en la dotación eléctrica del miércoles.', accion: 'Solicitar reprogramación y revisar condición previa al retorno.' },
  { ot: 'TF-09', status: 'Retenida', fecha: '', inicio: '', fin: '', motivo: 'Alcance incompleto en escenario con seguridad 5.', accion: 'Ingeniería define alcance y criterios de cierre; escalar antes de comprometer recursos.' },
  { ot: 'TF-10', status: 'Programada', fecha: '2026-01-09', inicio: '08:00', fin: '13:00', motivo: 'Trabajo listo, plazo viernes y ventana 08:00–14:00. Se asignan 08:00–13:00.', accion: '' },
];

export const ESCALATION_NOTE =
  'U-100-K-008 tiene seguridad 5. TF-06 (permiso no listo) y TF-09 (alcance incompleto) se mantienen retenidas, pero el escenario se escala a supervisor de mantenimiento, responsable de operación, ingeniería y prevención de riesgos. La rentabilidad económica no elimina este requisito.';

export interface FollowUpCard {
  id: 'efecto' | 'ejecucion';
  titulo: string;
  formula: string;
  fuente: string;
  unidad: string;
  responsable: string;
  plazo: string;
  frecuencia: string;
  accionDesvio: string;
}

export const FOLLOW_UP: FollowUpCard[] = [
  {
    id: 'efecto',
    titulo: 'Efecto · Recurrencia de cavitación por exposición',
    formula: '1.000 × eventos confirmados de cavitación del piloto / horas de marcha del mismo período',
    fuente: 'CSV 03 (eventos por ocurrencia) y CSV 02 (horas de marcha) de U-600-P-009',
    unidad: 'eventos/1.000 h de marcha',
    responsable: 'Supervisor de confiabilidad',
    plazo: 'Comparación tras exposición equivalente a la base anual',
    frecuencia: 'Revisión mensual',
    accionDesvio: 'Revisar condiciones de succión y eficacia del tratamiento; no afirmar mejora con exposición insuficiente.',
  },
  {
    id: 'ejecucion',
    titulo: 'Ejecución · Cumplimiento de OT con aceptación',
    formula: 'OT terminadas y aceptadas / OT programadas de la misma semana',
    fuente: 'Registro de ejecución de las OT programadas (no disponible)',
    unidad: 'fracción',
    responsable: 'Supervisor de mantenimiento',
    plazo: 'Al cierre de la semana 05–09/01/2026',
    frecuencia: 'Semanal',
    accionDesvio: 'Revisar incumplimientos, permisos, materiales, calidad y reprogramación.',
  },
];

export const EXECUTION_STATUS = 'Sin registros de ejecución';
