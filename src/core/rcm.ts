// Diagrama de decisión RCM II · ACT010-B (documentacion/fuentes/Diagrama_RCM_II.pdf).
// Transcripción literal del diagrama: preguntas de entrada H → S → E → O, cuatro ramas
// (H1–H5, S1–S4, O1–O3, N1–N3), salidas y criterios del pie. Funciones puras: no leen
// el Excel ni la interfaz; reciben respuestas Sí/No y devuelven la ruta que fija el diagrama.

export type Respuesta = 'Sí' | 'No';
export type EntradaId = 'H' | 'S' | 'E' | 'O';
export type RamaId = 'H' | 'S/E' | 'O' | 'N';

export const DIAGRAMA_FUENTE = 'documentacion/fuentes/Diagrama_RCM_II.pdf';
export const DIAGRAMA_INSTRUCCION = 'Parta del modo y su efecto en el FMECA. Clasifique la consecuencia y siga las respuestas Sí/No.';

export const ENTRADAS: Record<EntradaId, { titulo: string; pregunta: string }> = {
  H: { titulo: 'H · Evidencia de la pérdida', pregunta: '¿La pérdida de función sería evidente al operador en condiciones normales?' },
  S: { titulo: 'S · Seguridad', pregunta: '¿La falla puede causar lesiones o la muerte?' },
  E: { titulo: 'E · Ambiente', pregunta: '¿La falla puede infringir un requisito ambiental?' },
  O: { titulo: 'O · Operación', pregunta: '¿La falla afecta directamente la capacidad operacional?' },
};

/** Transiciones de entrada: a otra pregunta o a una rama. */
const ENTRADA_SIGUE: Record<EntradaId, Record<Respuesta, EntradaId | { rama: RamaId }>> = {
  H: { Sí: 'S', No: { rama: 'H' } },
  S: { Sí: { rama: 'S/E' }, No: 'E' },
  E: { Sí: { rama: 'S/E' }, No: 'O' },
  O: { Sí: { rama: 'O' }, No: { rama: 'N' } },
};

export type Salida =
  | 'Tarea a condición'
  | 'Reacondicionamiento cíclico'
  | 'Sustitución cíclica'
  | 'Búsqueda de fallas'
  | 'Combinar tareas'
  | 'Rediseño obligatorio'
  | 'Sin tarea programada'
  | 'Sin tarea proactiva programada';

export interface PreguntaRama {
  code: string;
  pregunta: string;
  /** Salida si la respuesta es Sí. */
  si: Salida;
}

export interface Rama {
  id: RamaId;
  titulo: string;
  preguntas: PreguntaRama[];
  /** Salida cuando la última pregunta responde No. */
  final: Salida;
  finalTexto: string;
}

const P = {
  cond: '¿Tarea a condición factible y eficaz?',
  reac: '¿Reacondicionar a intervalo es viable?',
  sust: '¿Sustituir a intervalo es viable?',
};

export const RAMAS: Record<RamaId, Rama> = {
  H: {
    id: 'H',
    titulo: 'H · Falla oculta',
    preguntas: [
      { code: 'H1', pregunta: P.cond, si: 'Tarea a condición' },
      { code: 'H2', pregunta: P.reac, si: 'Reacondicionamiento cíclico' },
      { code: 'H3', pregunta: P.sust, si: 'Sustitución cíclica' },
      { code: 'H4', pregunta: '¿Prueba periódica factible y eficaz?', si: 'Búsqueda de fallas' },
      { code: 'H5', pregunta: '¿La falla múltiple afecta seguridad o ambiente?', si: 'Rediseño obligatorio' },
    ],
    final: 'Sin tarea programada',
    finalTexto: 'Sin tarea programada. Justifique cualquier rediseño.',
  },
  'S/E': {
    id: 'S/E',
    titulo: 'S/E · Seguridad o ambiente',
    preguntas: [
      { code: 'S1', pregunta: P.cond, si: 'Tarea a condición' },
      { code: 'S2', pregunta: P.reac, si: 'Reacondicionamiento cíclico' },
      { code: 'S3', pregunta: P.sust, si: 'Sustitución cíclica' },
      { code: 'S4', pregunta: '¿Una combinación controla el riesgo?', si: 'Combinar tareas' },
    ],
    final: 'Rediseño obligatorio',
    finalTexto: 'Rediseño obligatorio',
  },
  O: {
    id: 'O',
    titulo: 'O · Consecuencia operacional',
    preguntas: [
      { code: 'O1', pregunta: P.cond, si: 'Tarea a condición' },
      { code: 'O2', pregunta: P.reac, si: 'Reacondicionamiento cíclico' },
      { code: 'O3', pregunta: P.sust, si: 'Sustitución cíclica' },
    ],
    final: 'Sin tarea proactiva programada',
    finalTexto: 'Sin tarea proactiva programada. Justifique cualquier rediseño.',
  },
  N: {
    id: 'N',
    titulo: 'N · Consecuencia no operacional',
    preguntas: [
      { code: 'N1', pregunta: P.cond, si: 'Tarea a condición' },
      { code: 'N2', pregunta: P.reac, si: 'Reacondicionamiento cíclico' },
      { code: 'N3', pregunta: P.sust, si: 'Sustitución cíclica' },
    ],
    final: 'Sin tarea proactiva programada',
    finalTexto: 'Sin tarea proactiva programada. Justifique cualquier rediseño.',
  },
};

/** Criterios del pie del diagrama. */
export const CRITERIO_GENERAL = 'Elija una tarea técnicamente factible y que se justifique por sus consecuencias.';
export const CRITERIOS = {
  condicion: 'Condición: señal y margen P–F.',
  ciclicas: 'Cíclicas: evidencia de edad o uso.',
  busqueda: 'Búsqueda: intervalo basado en la disponibilidad de la protección.',
  seguridad: 'En seguridad o ambiente, la tarea debe reducir el riesgo a un nivel tolerable.',
  h5: 'H5 evalúa la falla de la protección junto con la demanda.',
};

/** Criterios del pie que aplican a una salida en una rama (y a H5 si se pregunta). */
export function criteriosDe(rama: RamaId, salida: Salida, preguntados: string[]): string[] {
  const c: string[] = [];
  if (salida === 'Tarea a condición') c.push(CRITERIOS.condicion);
  if (salida === 'Reacondicionamiento cíclico' || salida === 'Sustitución cíclica') c.push(CRITERIOS.ciclicas);
  if (salida === 'Búsqueda de fallas') c.push(CRITERIOS.busqueda);
  if (rama === 'S/E') c.push(CRITERIOS.seguridad);
  if (preguntados.includes('H5')) c.push(CRITERIOS.h5);
  return c;
}

export interface PasoEntrada {
  id: EntradaId;
  respuesta: Respuesta;
  provisional: boolean;
}
export interface PasoRama {
  code: string;
  pregunta: string;
  respuesta: Respuesta;
  provisional: boolean;
  /** Lo que indica el diagrama tras esta respuesta. */
  sigue: string;
}

export interface Recorrido {
  entrada: PasoEntrada[];
  rama: RamaId | null;
  pasos: PasoRama[];
  salida: Salida | null;
  /** Alguna respuesta que lleva a la salida es provisional. */
  provisional: boolean;
  criterios: string[];
  /** Inconsistencias con el diagrama (respuestas que faltan o sobran). Vacío = ruta válida. */
  problemas: string[];
}

export interface RespuestaDada {
  respuesta: Respuesta;
  provisional?: boolean;
}

/**
 * Recorre el diagrama con respuestas dadas en orden. Las preguntas que se hacen las decide
 * el diagrama: la entrada usa las respuestas por letra (H, S, E, O) y la rama consume
 * las respuestas en el orden en que se dieron.
 */
export function recorrer(entrada: Partial<Record<EntradaId, RespuestaDada>>, respuestasRama: RespuestaDada[]): Recorrido {
  const problemas: string[] = [];
  const pasosEntrada: PasoEntrada[] = [];
  let actual: EntradaId | { rama: RamaId } = 'H';
  const preguntadas = new Set<EntradaId>();
  while (typeof actual === 'string') {
    const r: RespuestaDada | undefined = entrada[actual];
    preguntadas.add(actual);
    if (!r) {
      problemas.push(`Falta la respuesta a la pregunta ${actual} (${ENTRADAS[actual].pregunta}).`);
      break;
    }
    pasosEntrada.push({ id: actual, respuesta: r.respuesta, provisional: !!r.provisional });
    actual = ENTRADA_SIGUE[actual][r.respuesta];
  }
  for (const id of Object.keys(entrada) as EntradaId[]) {
    if (!preguntadas.has(id)) problemas.push(`Se respondió ${id}, pero el diagrama no llega a esa pregunta con las respuestas anteriores.`);
  }
  const rama = typeof actual === 'string' ? null : actual.rama;
  if (!rama) return { entrada: pasosEntrada, rama: null, pasos: [], salida: null, provisional: false, criterios: [], problemas };

  const def = RAMAS[rama];
  const pasos: PasoRama[] = [];
  let salida: Salida | null = null;
  let provisional = pasosEntrada.some((p) => p.provisional);
  for (let i = 0; i < respuestasRama.length; i++) {
    const q = def.preguntas[i];
    if (!q) {
      problemas.push(`Sobran respuestas: la rama ${rama} termina en ${def.preguntas[def.preguntas.length - 1].code}.`);
      break;
    }
    if (salida) {
      problemas.push(`Sobran respuestas: tras ${pasos[pasos.length - 1].code} Sí el diagrama ya termina en «${salida}».`);
      break;
    }
    const r = respuestasRama[i];
    const ultima = i === def.preguntas.length - 1;
    const sigue = r.respuesta === 'Sí' ? q.si : ultima ? def.finalTexto : `Pasa a ${def.preguntas[i + 1].code}`;
    pasos.push({ code: q.code, pregunta: q.pregunta, respuesta: r.respuesta, provisional: !!r.provisional, sigue });
    if (r.provisional) provisional = true;
    if (r.respuesta === 'Sí') salida = q.si;
    else if (ultima) salida = def.final;
  }
  if (!salida && !problemas.length) {
    const next = def.preguntas[pasos.length];
    problemas.push(`Ruta incompleta: falta responder ${next.code} (${next.pregunta}).`);
  }
  const criterios = salida ? criteriosDe(rama, salida, pasos.map((p) => p.code)) : [];
  return { entrada: pasosEntrada, rama, pasos, salida, provisional, criterios, problemas };
}

/** «S1 No → S2 No» con los códigos que fija el diagrama (no los del texto de entrada). */
export function rutaTexto(pasos: PasoRama[]): string {
  return pasos.map((p) => `${p.code} ${p.respuesta}${p.provisional ? ' provisional' : ''}`).join(' → ');
}

// ---------------------------------------------------------------------------
// Lectura de las respuestas registradas en Decision_RCM (texto libre del Excel).

const FIN = '(?=[\\s.,;:)]|$)';
// «\b» no sirve tras «í» (no es carácter de palabra en JS): se usa un fin explícito.
const RESP = new RegExp(`^(S[ií]|No)${FIN}\\s*(\\(?provisional\\)?)?`, 'i');
const norm = (a: string): Respuesta => (/^s/i.test(a) ? 'Sí' : 'No');

/** «H Sí (provisional). S Sí. E y O no aplican…» → respuestas de entrada por letra. */
export function leerEntrada(texto: string): Partial<Record<EntradaId, RespuestaDada>> {
  const out: Partial<Record<EntradaId, RespuestaDada>> = {};
  // Respuestas con mayúscula inicial («Sí», «No»); «no aplican» queda fuera.
  for (const m of texto.matchAll(new RegExp(`\\b([HSEO])\\s+(Sí|Si|No)${FIN}\\s*(\\(provisional\\))?`, 'g'))) {
    out[m[1] as EntradaId] = { respuesta: norm(m[2]), provisional: !!m[3] };
  }
  return out;
}

export interface RutaExcel {
  /** Códigos y respuestas tal como están escritos en el Excel. */
  pasos: { code: string; respuesta: Respuesta; provisional: boolean }[];
  /** Rama condicionada («Si H4 No: H5 Sí → rediseño obligatorio»). */
  alternativa: { si: string; respuesta: Respuesta; pasos: { code: string; respuesta: Respuesta; provisional: boolean }[]; salida: string } | null;
  /** Fragmentos que no se pudieron leer como «código respuesta». */
  noLeidos: string[];
}

function leerPasos(s: string, noLeidos: string[]) {
  return s
    .split('→')
    .map((x) => x.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .flatMap((x) => {
      const m = /^([HSON]\d)\s+(.*)$/.exec(x);
      const r = m && RESP.exec(m[2]);
      if (!m || !r) {
        noLeidos.push(x);
        return [];
      }
      return [{ code: m[1], respuesta: norm(r[1]), provisional: !!r[2] }];
    });
}

/** «H1 No → H2 No → H3 No → H4 Sí provisional. Si H4 No: H5 Sí → rediseño obligatorio.» */
export function leerRuta(texto: string): RutaExcel {
  const noLeidos: string[] = [];
  const [principal, ...resto] = texto.split(/\.\s+/);
  const pasos = leerPasos(principal, noLeidos);
  const alt = resto.join('. ').trim();
  let alternativa: RutaExcel['alternativa'] = null;
  if (alt) {
    const m = /^Si\s+([HSON]\d)\s+(S[ií]|No)\s*:\s*(.+)$/i.exec(alt.replace(/\.$/, ''));
    if (m) {
      const partes = m[3].split('→').map((x) => x.trim());
      const salida = partes.pop() ?? '';
      alternativa = { si: m[1], respuesta: norm(m[2]), pasos: leerPasos(partes.join(' → '), noLeidos), salida };
    } else noLeidos.push(alt);
  }
  return { pasos, alternativa, noLeidos };
}

export interface Conformidad {
  recorrido: Recorrido;
  /** Recorrido de la rama condicionada, si el Excel la declara. */
  alternativa: Recorrido | null;
  /** Ruta reconstruida con el diagrama, en el mismo formato del Excel. */
  rutaDiagrama: string;
  /** Salida del diagrama en el formato de «Política RCM» («… provisional» si la respuesta lo es). */
  politicaDiagrama: string | null;
  problemas: string[];
}

const minus = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Comprueba una fila de Decision_RCM contra el diagrama: toma solo las respuestas Sí/No
 * (en orden) y deja que el diagrama fije rama, códigos y salida. Las diferencias se informan;
 * no se corrige el Excel.
 */
export function conformidad(fila: { hseo: string; consecuencia: string; ruta: string; politica: string }): Conformidad {
  const entrada = leerEntrada(fila.hseo);
  const ruta = leerRuta(fila.ruta);
  const rec = recorrer(entrada, ruta.pasos);
  const problemas = [...rec.problemas];
  ruta.noLeidos.forEach((x) => problemas.push(`No se pudo leer «${x}» como «código respuesta».`));
  if (rec.rama && fila.consecuencia.trim() !== rec.rama) problemas.push(`Consecuencia registrada «${fila.consecuencia}»; con las respuestas H/S/E/O el diagrama lleva a la rama ${rec.rama}.`);
  ruta.pasos.forEach((p, i) => {
    const d = rec.pasos[i];
    if (d && d.code !== p.code) problemas.push(`La respuesta ${i + 1} está escrita como ${p.code}; en la rama ${rec.rama} esa pregunta es ${d.code}.`);
  });

  let alternativa: Recorrido | null = null;
  let altTexto = '';
  if (ruta.alternativa && rec.rama) {
    const a = ruta.alternativa;
    const idx = rec.pasos.findIndex((p) => p.code === a.si);
    if (idx < 0) problemas.push(`La rama condicionada parte de ${a.si}, que no está en la ruta principal.`);
    else {
      const previas = ruta.pasos.slice(0, idx).map((p) => ({ respuesta: p.respuesta, provisional: p.provisional }));
      alternativa = recorrer(entrada, [...previas, { respuesta: a.respuesta }, ...a.pasos]);
      alternativa.problemas.forEach((x) => problemas.push(`Rama condicionada: ${x}`));
      const nuevos = alternativa.pasos.slice(idx + 1);
      if (alternativa.salida && minus(alternativa.salida) !== minus(a.salida)) problemas.push(`Rama condicionada: el Excel indica «${a.salida}»; el diagrama lleva a «${alternativa.salida}».`);
      altTexto = `Si ${a.si} ${a.respuesta}: ${rutaTexto(nuevos)} → ${alternativa.salida ? minus(alternativa.salida) : '—'}.`;
    }
  }
  const politicaDiagrama = rec.salida ? `${rec.salida}${rec.pasos.some((p) => p.provisional) ? ' provisional' : ''}` : null;
  if (politicaDiagrama && fila.politica.trim() !== politicaDiagrama) problemas.push(`Política registrada «${fila.politica}»; la salida del diagrama es «${politicaDiagrama}».`);
  const rutaDiagrama = rutaTexto(rec.pasos) + (altTexto ? `. ${altTexto}` : '');
  return { recorrido: rec, alternativa, rutaDiagrama, politicaDiagrama, problemas };
}

/**
 * «S1: sin precursor… S2 y S3: no hay relación… Salida: …» → evidencia por código.
 * Las oraciones sin código quedan como evidencia general de la ruta.
 */
export function evidenciaPorPaso(texto: string): { porCodigo: Record<string, string>; general: string[] } {
  const porCodigo: Record<string, string> = {};
  const general: string[] = [];
  for (const frase of texto.split(/(?<=\.)\s+/).map((x) => x.trim()).filter(Boolean)) {
    const m = /^((?:[HSON]\d)(?:\s*(?:,|y)\s*[HSON]\d)*)\s*:\s*(.+)$/.exec(frase);
    if (m) m[1].split(/\s*(?:,|y)\s*/).forEach((c) => (porCodigo[c.trim()] = m[2]));
    else general.push(frase);
  }
  return { porCodigo, general };
}
